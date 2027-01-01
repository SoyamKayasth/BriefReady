import { describe, it, expect, vi } from "vitest";
import {
  active,
  apply,
  compare,
  copies,
  fresh,
  prove,
  questions,
  tasks,
  verify,
  type Candidate,
  type Source,
} from "shared";
import { extract } from "../../server/src/provider.ts";
import { cases, synthetic } from "../cases.ts";

function run(text: string, findings: Candidate[]) {
  const source: Source = { id: "request", kind: "request", text };
  return extract(
    async () => ({ findings }),
    { source },
    new AbortController().signal,
  );
}
describe("regressions from live golden review", () => {
  it("rechecks Marathi exclusion errors once and never turns unresolved wording into tasks", async () => {
    const d = fresh("तीन पानांची वेबसाइट बनवा। लॉगिन नको।");
    const source = d.sources[0];
    const c: Candidate = {
      key: "feature.auth",
      category: "feature",
      status: "Confirmed",
      intent: "required",
      label: "लॉगिन",
      value: "लॉगिन",
      reason: "Review",
      question: null,
      evidence: { sourceId: source.id, quote: "लॉगिन नको।", occurrence: null },
    };
    for (const correct of [true, false]) {
      const provider = vi.fn(
        async (_input: unknown, _signal: AbortSignal, correction?: string) => ({
          findings: [
            correction && correct
              ? { ...c, value: "लॉगिन नको।", intent: "excluded" }
              : c,
          ],
        }),
      );
      d.findings = await extract(
        provider,
        { source, language: "Marathi" },
        new AbortController().signal,
      );
      expect(provider).toHaveBeenCalledTimes(2);
      expect(d.findings[0].intent).toBe(correct ? "excluded" : "unknown");
      expect(d.findings[0].status).toBe(correct ? "Confirmed" : "Unclear");
      expect(tasks(d)).toEqual([]);
      expect(prove(d.findings[0], d.sources)).toBe(true);
    }
  });
  it("keeps scope separate from vague delivery and design terms", async () => {
    const d = fresh("Create a modern portal quickly.");
    d.sources[0].id = "request";
    const [base] = synthetic(cases[0].initial, "request");
    d.findings = await run(d.sources[0].text, [
      {
        ...base,
        value: "Create a modern portal quickly.",
        evidence: {
          sourceId: "request",
          quote: d.sources[0].text,
          occurrence: null,
        },
      },
    ]);
    expect(tasks(d).map((f) => f.value)).toEqual(["Create a portal."]);
  });
  it("asks about missing web scope and approvals without inventing tasks", async () => {
    const d = fresh(cases[0].text);
    d.sources[0].id = "request";
    d.findings = await run(
      d.sources[0].text,
      synthetic(cases[0].initial.slice(0, 1), "request"),
    );
    expect(questions(d)[0].category).toMatch(/feature|deliverable/);
    expect(
      active(d).some(
        (x) => x.category === "approval" && x.status === "Missing",
      ),
    ).toBe(true);
    expect(tasks(d)).toHaveLength(1);
  });
  it("rejects an all-gap answer for an explicit action and requests one correction", async () => {
    const source: Source = {
      id: "r",
      kind: "request",
      text: "Build a dashboard.",
    };
    const initial = synthetic(cases[0].initial, "r");
    const provider = vi.fn().mockResolvedValue({ findings: initial.slice(3) });
    await expect(
      extract(provider, { source }, new AbortController().signal),
    ).rejects.toMatchObject({ status: 422 });
    expect(provider).toHaveBeenCalledTimes(2);
    expect(provider.mock.calls[1][2]).toBe("ACTION_EVIDENCE");
  });
  it("keeps both verified clauses in a combined conflicting citation", async () => {
    const text = cases[5].text;
    const [a] = synthetic(cases[5].initial, "request");
    const [row] = await run(text, [
      {
        ...a,
        value: null,
        status: "Unclear",
        intent: "conflicting",
        question: "Which date?",
        evidence: { sourceId: "request", quote: text, occurrence: null },
      },
    ]);
    expect(row.spans.map((x) => x.start)).toEqual([0, 22]);
    expect(prove(row, [{ kind: "request", id: "request", text }])).toBe(true);
  });
  it("uses context outside short reply citations and never commits an ambiguous addition as work", async () => {
    const d = fresh(cases[3].text);
    d.sources[0].id = "request";
    d.findings = await run(
      cases[3].text,
      synthetic(cases[3].initial, "request"),
    );
    const source: Source = {
      id: "reply",
      kind: "reply",
      text: "Add a newsroom.",
    };
    const [row] = synthetic(cases[3].updates, source.id);
    const after = verify(
      {
        ...row,
        status: "Confirmed",
        intent: "required",
        value: "a newsroom",
        question: null,
        evidence: { sourceId: "reply", quote: "a newsroom", occurrence: null },
      },
      source,
    );
    const [proposal] = compare(0, active(d), [after], source);
    const next = apply(d, source, [{ ...proposal, disposition: "Accept" }]);
    expect(tasks(next)).toEqual(tasks(d));
    expect(copies(next).questions).toMatch(/pages or sections/);
  });
  it("counts explicit closed lists with punctuation and does not ask website questions for a logo", async () => {
    const [list] = synthetic(cases[2].updates, "request");
    const text = "News, Careers and Support only.";
    const d = fresh(text);
    d.findings = await run(text, [
      {
        ...list,
        value: text,
        evidence: { sourceId: "request", quote: text, occurrence: null },
      },
    ]);
    expect(copies(d).brief).toContain("3 pages (News, Careers and Support)");
    const logo = await run(
      cases[16].text,
      synthetic([...cases[16].initial, cases[0].initial[3]], "request"),
    );
    expect(logo.some((f) => f.key === "site.pages")).toBe(false);
  });
});
it("keeps explicit supply evidence, without guessing a supplier", async () => {
  const text = "Build a static page with supplied text and images.";
  const base = synthetic(cases[0].initial, "request");
  const task = {
    ...base[0],
    value: "Build a static page",
    evidence: {
      sourceId: "request",
      quote: "Build a static page",
      occurrence: null,
    },
  };
  const gap = { ...base[5], question: "Who will provide the copy and photos?" };
  const rows = await run(text, [task, gap]);
  expect(rows.map((f) => f.value)).toEqual([
    "Build a static page",
    "supplied text and images",
  ]);
  expect(rows[1].actionable).toBe(false);
  const conditional = await run(text + " Only if agreed.", [task, gap]);
  expect(conditional.some((x) => x.key === "content.supplied")).toBe(false);
});
it("merges conflicting date alternatives under distinct suffixed keys", async () => {
  const rows = synthetic(cases[5].initial, "request").map((f, i) => ({
    ...f,
    key: i ? "deadline.launch.second" : "deadline.launch",
    status: "Unclear" as const,
    intent: "conflicting" as const,
    question: "When should we launch?",
  }));
  const checked = await run(cases[5].text, rows);
  expect(checked).toHaveLength(1);
  expect(checked[0].spans).toHaveLength(2);
});
