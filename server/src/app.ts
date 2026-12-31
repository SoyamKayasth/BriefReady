import express, { type ErrorRequestHandler, type Response } from "express";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import {
  request,
  uid,
  type Source,
  reply,
  source as sourceSchema,
  finding,
  prove,
  compare,
} from "shared";
import { extract, Failure, live, fixture, type Provider } from "./provider.ts";
const body = z.strictObject({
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
      code !== "INSUFFICIENT_QUOTA" && [422, 429, 502, 504].includes(status),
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
      : mode === "live" && env.OPENAI_API_KEY
        ? live(env.OPENAI_API_KEY, env.AI_MODEL || "gpt-5.4-mini")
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
        extract(provider, { source, current: context }, signal),
        new Promise<never>((_, reject) =>
          signal.addEventListener("abort", () => reject(Error())),
        ),
      ]);
      const warnings = findings.flatMap((f) => f.flags);
      res.json({
        revision,
        ...(source.kind === "reply"
          ? { proposals: compare(revision, current, findings) }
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
      const upstream = e as { status?: number; code?: string; type?: string };
      if (upstream?.status === 429) {
        if (
          upstream.code === "insufficient_quota" ||
          upstream.type === "insufficient_quota"
        )
          return error(
            res,
            429,
            "INSUFFICIENT_QUOTA",
            "OpenAI API quota unavailable. Check API billing and project limits or review manually.",
          );
        return error(
          res,
          429,
          "PROVIDER_LIMIT",
          "OpenAI request limit reached. Wait before retrying or review manually.",
        );
      }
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
