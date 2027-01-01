import { it, expect } from "vitest";
import {
  assess,
  baseDraft,
  verify,
  compare,
  apply,
  fresh,
  candidate,
  copies,
  tasks,
  scopeImpact,
  type Candidate,
  type Source,
} from "shared";
function row(
  s: Source,
  quote = s.text,
  category: Candidate["category"] = "deliverable",
  intent: Candidate["intent"] = "required",
  value = quote,
) {
  return verify(
    {
      key: category,
      category,
      label: "Item",
      intent,
      value,
      status: "Confirmed",
      evidence: { quote, sourceId: s.id, occurrence: null },
      question: null,
      reason: "Review this",
    },
    s,
  );
}
it("scores only active verified decisions and accepts legacy drafts", () => {
  const d = baseDraft.parse(
    fresh("Build a shop. No login. Launch Friday. Client supplies photos."),
  );
  expect(assess(d).score).toBe(0);
  const s = d.sources[0];
  d.findings = [
    row(s, "Build a shop"),
    row(s, "No login", "feature", "excluded"),
    row(s, "Launch Friday", "deadline"),
    row(s, "Client supplies photos", "responsibility"),
  ];
  expect(assess(d).score).toBe(70);
  expect(tasks(d)).toHaveLength(1);
  const partial = {
    ...d.findings[1],
    status: "Unclear" as const,
    intent: "tentative" as const,
    question: "Should we include login?",
  };
  d.findings[1] = partial;
  expect(assess(d).score).toBe(60);
  expect(assess(d).blockers).toEqual([partial]);
  partial.flags.push("verify");
  expect(assess(d).score).toBe(50);
  d.findings[0].spans[0].start++;
  expect(assess(d).score).toBe(30);
});
it("risk advice needs valid evidence and stays internal", () => {
  const d = fresh("Launch Friday");
  const f = row(d.sources[0], undefined, "deadline");
  f.risk = {
    severity: "High",
    consequence: "Private risk",
    mitigation: "Check dependencies",
  };
  d.findings = [f];
  expect(assess(d).risks[0].ai).toBe(true);
  expect(copies(d).all).not.toContain("Private risk");
  expect(
    baseDraft.safeParse({
      ...d,
      findings: [{ ...f, risk: { ...f.risk, severity: "Severe" } }],
    }).success,
  ).toBe(false);
  expect(
    candidate.shape.risk.safeParse({ ...f.risk, mitigation: "x".repeat(401) })
      .success,
  ).toBe(false);
  f.spans[0].start++;
  expect(assess(d).risks[0].ai).toBe(false);
  f.active = false;
  expect(assess(d).risks).toHaveLength(0);
});
it("keeps high-impact payments separate from ownership and supports explicit review", () => {
  const d = fresh("Build three pages.");
  d.findings = [row(d.sources[0])];
  const s: Source = {
    kind: "reply",
    id: "later",
    text: "Add payments. I will send photos.",
  };
  const [p, q] = compare(
    0,
    d.findings,
    [
      row(s, "Add payments", "feature"),
      row(s, "I will send photos", "responsibility"),
    ],
    s,
  );
  expect(scopeImpact(p).slice(0, 2)).toEqual(["Additional scope", "High"]);
  expect(scopeImpact(q)[0]).toBe("Ownership update");
  expect(compare(0, d.findings, d.findings)).toEqual([]);
  p.disposition = "Clarify";
  q.disposition = "Accept";
  const next = apply(d, s, [p, q]);
  expect(next.pending?.proposals).toHaveLength(1);
  expect(assess(next).score).toBe(35);
  const pending = next.pending!.proposals[0];
  pending.disposition = "Keep out of scope";
  expect(copies(apply(next, s, [pending])).all).not.toContain("payments");
  pending.disposition = "Accept";
  expect(tasks(apply(next, s, [pending]))).toHaveLength(2);
});
it.each(["लॉगिन नहीं चाहिए।", "लॉगिन नको।", "Login nahi chahiye."])(
  "preserves exclusions in %s",
  (text) => {
    const d = fresh("🎯 " + text),
      s = d.sources[0];
    expect(row(s, text, "feature").status).toBe("Unclear");
    const f = row(s, text, "feature", "excluded");
    expect(f.status).toBe("Confirmed");
    expect(f.spans[0].start).toBe(3);
    d.findings = [f];
    expect(tasks(d)).toHaveLength(0);
  },
);
it.each(["शायद भुगतान जोड़ें।", "पेमेंट नंतर जोडा।", "Shayad payment add karo."])(
  "does not promote tentative text %s",
  (text) => {
    expect(row(fresh(text).sources[0]).status).toBe("Unclear");
  },
);
it("protects ownership and numbers in mixed replies", () => {
  const s: Source = {
    kind: "reply",
    id: "r",
    text: "मी फोटो पाठवेन। तीन पेज बनाओ।",
  };
  expect(row(s, "फोटो पाठवेन", "feature").status).toBe("Unclear");
  expect(row(s, "फोटो पाठवेन", "responsibility").status).toBe("Unclear");
  expect(row(s, "पेज बनाओ").status).toBe("Unclear");
  expect(row(s, "तीन पेज बनाओ").status).toBe("Confirmed");
});
