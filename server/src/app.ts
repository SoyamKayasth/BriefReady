import express, { type ErrorRequestHandler, type Response } from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import {
  request,
  language,
  uid,
  type Source,
  reply,
  source as sourceSchema,
  finding,
  prove,
  compare,
} from "shared";
import { createGeminiProvider } from "./gemini.ts";
import { extract, Failure, fixture, type Provider } from "./provider.ts";
const body = z.strictObject({
  language: language.optional(),
  request,
  revision: z.number().int().nonnegative(),
});
function error(res: Response, status: number, code: string, message: string) {
  if (status === 429 && !res.hasHeader("Retry-After"))
    res.set("Retry-After", "60");
  res.status(status).json({
    code,
    message,
    requestId: res.locals.id,
    retryable:
      code === "MODEL_UNAVAILABLE" || [422, 429, 502, 504].includes(status),
  });
}
export function app(env: NodeJS.ProcessEnv = process.env, injected?: Provider) {
  const api = express(),
    production = env.NODE_ENV === "production";
  const mode =
    env.AI_MODE === "live"
      ? "live"
      : !production && env.AI_MODE === "fixture"
        ? "fixture"
        : "manual";
  const provider =
    injected ||
    (mode === "fixture"
      ? fixture
      : mode === "live" && env.GEMINI_API_KEY?.trim()
        ? createGeminiProvider(
            env.GEMINI_API_KEY.trim(),
            env.GEMINI_MODEL?.trim() || undefined,
          )
        : null);
  api.disable("x-powered-by");
  api.use(
    helmet({
      strictTransportSecurity: production ? undefined : false,
      contentSecurityPolicy: {
        directives: { "upgrade-insecure-requests": null },
      },
    }),
  );
  api.use("/api", (req, res, next) => {
    res.locals.id = uid();
    res.set("Cache-Control", "no-store");
    const origin = req.headers.origin;
    if (
      origin &&
      origin !==
        (env.CLIENT_ORIGIN || (!production && "http://127.0.0.1:5173")) &&
      origin !== "http://" + req.headers.host &&
      origin !== "https://" + req.headers.host
    )
      return error(res, 400, "ORIGIN", "Origin not allowed.");
    if (origin)
      res.set({
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers": "Content-Type",
        "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
        Vary: "Origin",
      });
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });
  api.get("/api/health", (_, res) => {
    res.json({ mode, available: !!provider });
  });
  api.use(
    "/api",
    rateLimit({
      windowMs: 60000,
      limit: Number(env.RATE_LIMIT_PER_MINUTE) || 10,
      legacyHeaders: false,
      standardHeaders: true,
      handler: (_, res) =>
        error(res, 429, "RATE", "Please wait a minute before retrying."),
    }),
    express.json({ limit: "256kb" }),
  );
  const replyBody = z.strictObject({
    language: language.optional(),
    revision: body.shape.revision,
    reply,
    sources: z.array(sourceSchema).min(1).max(100),
    currentDecisions: z.array(finding).max(200),
  });
  api.post(["/api/analyze", "/api/replies/analyze"], async (req, res) => {
    const parsed = (req.path.includes("replies") ? replyBody : body).safeParse(
      req.body,
    );
    if (!parsed.success)
      return error(
        res,
        parsed.error.issues.some((issue) => issue.code === "too_big")
          ? 413
          : 400,
        "INPUT",
        "Check input and size limits.",
      );
    if (!provider)
      return error(
        res,
        503,
        "CONFIG",
        "AI is unavailable. Configure live mode and a server key or review manually.",
      );
    const { revision } = parsed.data;
    const data = parsed.data;
    const source: Source =
      "request" in data
        ? { ...data.request, kind: "request" }
        : { ...data.reply, kind: "reply" };
    const current = "currentDecisions" in data ? data.currentDecisions : [];
    if ("sources" in data) {
      if (
        data.sources.reduce((n, s) => n + s.text.length, source.text.length) >
        30000
      )
        return error(
          res,
          413,
          "LIMIT",
          "Total source limit is 30,000 characters.",
        );
      if (
        new Set([...data.sources, source].map((s) => s.id)).size !==
          data.sources.length + 1 ||
        data.sources.some((s, i) => s.kind !== (i ? "reply" : "request")) ||
        current.some((f) => !f.active || !f.accepted || !prove(f, data.sources))
      )
        return error(
          res,
          400,
          "EVIDENCE",
          "Check prior evidence before comparing.",
        );
    }
    const context = current.map(({ key, category, value, intent, status }) => ({
      key,
      category,
      value,
      intent,
      status,
    }));
    const controller = new AbortController(),
      signal = controller.signal;
    const timer = setTimeout(
      () => controller.abort(),
      Number(env.AI_TIMEOUT_MS) || 20000,
    );
    res.once("close", () => controller.abort());
    try {
      const findings = await Promise.race([
        extract(
          provider,
          { source, current: context, language: data.language },
          signal,
        ),
        new Promise<never>((_, reject) =>
          signal.addEventListener("abort", () => reject(Error())),
        ),
      ]);
      const warnings = findings.flatMap((f) => f.flags);
      res.json({
        revision,
        ...(source.kind === "reply"
          ? { proposals: compare(revision, current, findings, source) }
          : { findings }),
        warnings,
        requestId: res.locals.id,
      });
    } catch (e) {
      if (res.destroyed) return;
      if (signal.aborted)
        return error(
          res,
          504,
          "TIMEOUT",
          "Analysis timed out. Retry or review manually.",
        );
      if (e instanceof Failure) return error(res, e.status, e.code, e.message);
      const upstream = e as { status?: number };
      if (upstream?.status === 503)
        return error(
          res,
          503,
          "MODEL_UNAVAILABLE",
          "The selected Gemini model is temporarily unavailable. Retry later or review manually.",
        );
      if (upstream?.status === 429)
        return error(
          res,
          429,
          "PROVIDER_LIMIT",
          "Gemini quota or rate limit reached. Check usage limits or review manually.",
        );
      if ([400, 401, 403, 404].includes(upstream?.status ?? 0))
        return error(
          res,
          503,
          "CONFIG",
          "Check the Gemini key, model and access on the server or review manually.",
        );
      if (upstream?.status === 504)
        return error(
          res,
          504,
          "TIMEOUT",
          "Gemini timed out. Retry or review manually.",
        );
      return error(
        res,
        502,
        "UPSTREAM",
        "Provider unavailable. Retry or review manually.",
      );
    } finally {
      clearTimeout(timer);
    }
  });
  api.use("/api", (_, res) => error(res, 404, "ROUTE", "Unknown API route."));
  api.use(((err, req, res, next) => {
    void next;
    const large = err.type === "entity.too.large";
    error(
      res,
      large ? 413 : 400,
      "BODY",
      large ? "Payload too large." : "Invalid JSON.",
    );
  }) as ErrorRequestHandler);
  return api;
}
