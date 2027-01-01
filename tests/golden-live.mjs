// Explicitly opt-in. Only the master JSON's synthetic texts go to Gemini.
import { readFileSync, writeFileSync } from "node:fs";
import { setTimeout as wait } from "node:timers/promises";
import { createHash } from "node:crypto";
import http from "supertest";
import { app } from "../server/src/app.ts";
import { createGeminiProvider } from "../server/src/gemini.ts";
import { active, apply, copies, fresh, prove, tasks, questions } from "shared";
const { GEMINI_API_KEY: key, GEMINI_MODEL: model, AI_MODE } = process.env;
const [run, ...ids] = process.argv.slice(2);
if (!key || !model || AI_MODE !== "live" || !/^[-a-z0-9]+$/.test(run || ""))
  throw Error("Set live credentials and supply a new run name");
const spec = JSON.parse(
  readFileSync("BriefReady_Codex_Master_Prompt.json", "utf8"),
);
const path = "docs/gemini-" + run + ".json";
const entries = [];
const results = {
  model,
  started: new Date().toISOString(),
  promptVersion: JSON.parse(
    readFileSync("BriefReady_v2.0_Master_Prompt.json", "utf8"),
  ).version,
  adapterSHA256: createHash("sha256")
    .update(readFileSync("server/src/gemini.ts"))
    .digest("hex"),
  entries,
};
writeFileSync(path, JSON.stringify(results), { flag: "wx" });
const real = createGeminiProvider(key, model);
function snapshot(d) {
  const rows = active(d);
  return {
    riskCount: rows.filter((f) => f.risk).length,
    decisions: rows.map(
      ({ key, status, intent, category, value, flags, spans }) => ({
        key,
        status,
        intent,
        category,
        value,
        flags,
        spans,
      }),
    ),
    proofValid: rows.every(
      (f) => prove(f, d.sources) && (f.status === "Missing" || f.spans.length),
    ),
    brief: copies(d).brief,
    work: tasks(d).map((f) => f.value),
    questions: questions(d).map((f) => [f.key, f.question]),
  };
}
let next = 0;
for (const [index, [text, reply, expected]] of spec.golden_cases.entries()) {
  const id = index + 1;
  if (ids.length && !ids.includes(String(id))) continue;
  const entry = { id, expected, calls: [] };
  entries.push(entry);
  let portfolio;
  const api = app(
    { AI_MODE: "live", AI_TIMEOUT_MS: process.env.AI_TIMEOUT_MS },
    async (input, signal, correction) => {
      const call = { kind: input.source.kind, correction: correction || null };
      entry.calls.push(call);
      const start = Date.now();
      next = start + 5000;
      try {
        const data = await real(input, signal, correction);
        if (id === 16) portfolio = data;
        return data;
      } finally {
        call.ms = Date.now() - start;
      }
    },
  );
  async function post(path, body) {
    await wait(Math.max(0, next - Date.now()));
    const r = await http(api)
      .post("/api/" + path)
      .send(body);
    if (r.status !== 200) {
      entry.error = { status: r.status, code: r.body.code };
      throw Error("API");
    }
    return r.body;
  }
  try {
    let d = fresh(text);
    d.sources[0].id = "request";
    d.findings = (
      await post("analyze", { request: { id: "request", text }, revision: 0 })
    ).findings;
    entry.initial = snapshot(d);
    if (id === 16) {
      // Replay the live candidate with just the quote corrupted, offline.
      let attempts = 0;
      const original = portfolio.findings.find((f) => f.evidence);
      if (!original) throw Error("Missing portfolio evidence");
      const fault = app({ AI_MODE: "live" }, async () => {
        attempts++;
        return {
          findings: [
            {
              ...original,
              evidence: {
                ...original.evidence,
                quote: "five pages",
                occurrence: null,
              },
            },
          ],
        };
      });
      const rejected = await http(fault)
        .post("/api/analyze")
        .send({ revision: 0, request: { id: "request", text } });
      entry.faultInjection = {
        offline: true,
        attempts,
        status: rejected.status,
        code: rejected.body.code,
        partial: "findings" in rejected.body,
      };
    }
    if (reply) {
      const s = { id: "reply", text: reply };
      const before = copies(d).all;
      const { proposals } = await post("replies/analyze", {
        sources: d.sources,
        currentDecisions: active(d),
        reply: s,
        revision: 0,
      });
      entry.pendingUnchanged = before === copies(d).all;
      for (const p of proposals)
        p.disposition =
          id === 5 && p.evidence.some((a) => /five/i.test(a.quote))
            ? "Reject"
            : p.operation === "conflict"
              ? "Leave open"
              : "Accept";
      entry.choices = proposals.map((p) => ({
        operation: p.operation,
        key: p.decisionKey,
        choice: p.disposition,
        flags: p.after.flags,
        proof: p.evidence,
      }));
      d = apply(d, { ...s, kind: "reply" }, proposals);
      entry.after = snapshot(d);
    }
  } catch (e) {
    entry.error ??= { code: "CHECK", name: e.name };
  }
  writeFileSync(path, JSON.stringify(results, null, 2) + "\n");
  console.log(
    id,
    entry.error?.code || "processed",
    entry.calls.map((c) => c.ms),
  );
  if (entry.error?.status === 429 || entry.error?.code === "CONFIG") break;
}
