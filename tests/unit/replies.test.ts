import { it, expect } from "vitest";
import { apply, active, fresh, tasks, copies, questions } from "shared";
import { app } from "../../server/src/app.ts";
import http from "supertest";
import { cases } from "../cases.ts";
it("preserves count, accepts photos, guards stale updates and duplicates", async () => {
  const api = app({ AI_MODE: "fixture" }),
    d = fresh(cases[4].text),
    s = { kind: "reply" as const, id: "s", text: cases[4].reply! };
  d.findings = (
    await http(api)
      .post("/api/analyze")
      .send({
        request: { id: d.sources[0].id, text: d.sources[0].text },
        revision: 0,
      })
      .expect(200)
  ).body.findings;
  const proposals = (
    await http(api)
      .post("/api/replies/analyze")
      .send({
        sources: d.sources,
        revision: 0,
        currentDecisions: active(d),
        reply: { id: "s", text: s.text },
      })
      .expect(200)
  ).body.proposals;
  expect(() => apply(d, s, proposals)).toThrow();
  proposals[0].disposition = "Reject";
  proposals[1].disposition = "Reject";
  expect(copies(apply(d, s, proposals))).toEqual(copies(d));
  proposals[1].disposition = "Accept";
  const next = apply(d, s, proposals);
  expect(tasks(next).map((f) => f.value)).toEqual(["Build three pages"]);
  expect(copies(next).brief).toContain("I will send the photos");
  expect(() => apply(next, s, proposals)).toThrow();
  expect(() => apply({ ...d, revision: 1 }, s, proposals)).toThrow();
});
it("orders estimate blockers before style", async () => {
  const d = fresh(cases[0].text);
  d.findings = (
    await http(app({ AI_MODE: "fixture" }))
      .post("/api/analyze")
      .send({ request: { id: "r", text: cases[0].text }, revision: 0 })
      .expect(200)
  ).body.findings;
  expect(questions(d).map((x) => x.key)).toEqual(cases[0].priority);
});
