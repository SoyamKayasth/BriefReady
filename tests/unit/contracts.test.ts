import { it, expect } from "vitest";
import {
  matches,
  request,
  output,
  verify,
  type Source,
  type Candidate,
} from "shared";
const s: Source = {
  kind: "request",
  id: "r",
  text: "🌿 Build a\n  café. No login. No login.",
};
export const sample: Candidate = {
  key: "login",
  category: "feature",
  label: "Login",
  value: "login",
  intent: "required",
  status: "Confirmed",
  question: null,
  reason: "Requested",
  evidence: { sourceId: "r", quote: "login", occurrence: null },
};
it("maps UTF-16 back to raw text", () => {
  expect(matches(s, "Build a café")).toEqual([
    { sourceId: "r", start: 3, end: 17, quote: "Build a\n  café" },
  ]);
  expect(matches(s, "Cafe")).toHaveLength(0);
});
it("blocks ambiguous and negated evidence", () => {
  expect(verify(sample, s).spans).toHaveLength(0);
  expect(
    verify({ ...sample, evidence: { ...sample.evidence!, occurrence: 1 } }, s)
      .status,
  ).toBe("Unclear");
});
it("rejects invalid input", () => {
  for (const text of [" ", "a".repeat(10001)])
    expect(request.safeParse({ id: "a", text }).success).toBe(false);
  expect(request.safeParse({ id: "a", text: "a".repeat(10000) }).success).toBe(
    true,
  );
  for (const findings of [[{ ...sample, extra: true }], Array(81).fill(sample)])
    expect(output.safeParse({ findings }).success).toBe(false);
});
it.each(["Make that five pages", "Make that five pages."])(
  "keeps the next sentence's owner out of the quote %s",
  (quote) => {
    const source: Source = {
      kind: "reply",
      id: "s",
      text: "Make that five pages. I will send the photos.",
    };
    const f = verify(
      {
        ...sample,
        key: "site.pages",
        label: "Pages",
        category: "deliverable",
        value: "five pages",
        evidence: { sourceId: source.id, quote, occurrence: null },
      },
      source,
    );
    expect(f.flags).toEqual([]);
    expect(f.status).toBe("Confirmed");
    expect(f.accepted).toBe(false);
  },
);
it("still checks conditions after a partial quote", () => {
  const source: Source = {
    kind: "request",
    id: "r",
    text: "Build login if the budget allows.",
  };
  expect(verify(sample, source).status).toBe("Unclear");
});
