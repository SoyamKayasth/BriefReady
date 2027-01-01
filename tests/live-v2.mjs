// Opt-in synthetic multilingual checks. Charges may apply.
import http from "supertest";
import assert from "node:assert/strict";
import { app } from "../server/src/app.ts";
import { assess, fresh, prove, tasks, apply, scopeImpact } from "shared";
const { AI_MODE, GEMINI_API_KEY, GEMINI_MODEL } = process.env;
assert(AI_MODE === "live" && GEMINI_API_KEY && GEMINI_MODEL);
const api = app({ AI_MODE, GEMINI_API_KEY, GEMINI_MODEL });
const samples = [
  ["Hindi", "तीन पेज की वेबसाइट बनाओ। लॉगिन नहीं चाहिए।", /तीन/],
  ["Marathi", "तीन पानांची वेबसाइट बनवा। लॉगिन नको।", /तीन/],
  ["Hinglish", "Teen pages ki website banao. Login nahi chahiye.", /teen/i],
];
for (const [language, text, count] of samples) {
  if (process.argv[2] && language !== process.argv[2]) continue;
  const d = fresh(text);
  const { id } = d.sources[0];
  const start = Date.now();
  const response = await http(api)
    .post("/api/analyze")
    .send({ language, revision: 0, request: { id, text } });
  console.log(
    language,
    response.status,
    Date.now() - start,
    "ms",
    response.body.code || "",
  );
  if (response.status === 429) throw Error("Rate limited");
  try {
    assert.equal(response.status, 200);
    d.findings = response.body.findings;
    const verified = d.findings.every((f) => prove(f, d.sources));
    const advice = assess(d).risks.filter((r) => r.ai).length;
    console.log({
      verified,
      spans: d.findings.flatMap((f) => f.spans).length,
      excluded: d.findings
        .filter((f) => f.intent === "excluded")
        .map((f) => f.value),
      flags: d.findings.flatMap((f) => f.flags),
      advice,
      work: tasks(d).map((f) => f.value),
      questions: d.findings.map((f) => f.question).filter(Boolean),
    });
    assert(verified && advice > 0);
    assert(tasks(d).some((f) => count.test(f.value)));
    assert(
      d.findings.some(
        (f) => f.intent === "excluded" && /लॉगिन|login/i.test(f.value),
      ),
    );
    assert(!tasks(d).some((f) => /लॉगिन|login/i.test(f.value)));
    assert(
      d.findings.some(
        (f) =>
          f.question &&
          (language === "Hinglish"
            ? /\b(kya|kaun|kab|kis|kaise|kab tak|hai|hain|chahiye|karega|aap)\b/i
            : /[अ-ह]/
          ).test(f.question),
      ),
    );
    if (language === "Hindi") {
      const reply = { id: "change", text: "Online payment भी जोड़ो।" };
      const replyStart = Date.now();
      const change = await http(api).post("/api/replies/analyze").send({
        language,
        revision: 0,
        reply,
        sources: d.sources,
        currentDecisions: d.findings,
      });
      console.log(
        "Mixed reply",
        change.status,
        Date.now() - replyStart,
        "ms",
        change.body.code || "",
      );
      assert.equal(change.status, 200);
      const additions = change.body.proposals;
      assert(
        additions.every((p) => prove(p.after, [{ ...reply, kind: "reply" }])),
      );
      console.log(
        "Mixed reply",
        additions.map((p) => scopeImpact(p).slice(0, 2)),
      );
      assert(
        additions.some(
          (p) => scopeImpact(p)[1] === "High" && /payment/i.test(p.after.value),
        ),
      );
      for (const p of additions) p.disposition = "Accept";
      assert(
        tasks(apply(d, { ...reply, kind: "reply" }, additions)).some((f) =>
          /payment/i.test(f.value),
        ),
      );
    }
  } catch (e) {
    console.error(
      language,
      e.name,
      e.stack.split("\n").find((line) => line.includes("live-v2.mjs")),
    );
    process.exitCode = 1;
  }
}
