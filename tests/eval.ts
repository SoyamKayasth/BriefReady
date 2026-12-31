import { cases } from "./cases.ts";
import { fixture, extract, Failure } from "../server/src/provider.ts";
import {
  active,
  apply,
  fresh,
  prove,
  questions,
  compare,
  tasks,
  type Source,
} from "shared";
import { writeFileSync } from "node:fs";
const work = [
  ["Build a website"],
  ["Build three pages: Home, Menu and Contact"],
  ["Build a website", "Home, Menu and Contact"],
  ["Build a three-page site"],
  ["Build three pages"],
  [],
  [],
  ["Build a catalogue"],
  ["Create an app"],
  ["Build a site", "create illustrations"],
  [],
  ["Build a contact form"],
  ["Build a café website"],
  ["Create a landing page"],
  ["Show <b>Welcome</b>"],
  [],
  ["Create a logo in SVG"],
  [],
  ["Build a homepage"],
  ["Build one static Home page"],
];
const report = [];
for (const [i, c] of cases.entries()) {
  let d = fresh(c.text),
    attempts = 0;
  const run = (source: Source) =>
    extract(
      (...args) => {
        attempts++;
        return fixture(...args);
      },
      { source },
      new AbortController().signal,
    );
  let blocked = false;
  try {
    d.findings = await run(d.sources[0]);
  } catch (e) {
    if (i !== 15 || !(e instanceof Failure) || e.status !== 422) throw e;
    blocked = attempts === 2;
  }
  let count = 0;
  if (c.reply) {
    const s: Source = { id: "reply", kind: "reply", text: c.reply };
    const proposals = compare(0, active(d), await run(s), s);
    count = proposals.length;
    d = apply(
      d,
      s,
      proposals.map((p) => ({
        ...p,
        disposition:
          i === 4 && p.decisionKey === "site.pages" ? "Reject" : "Accept",
      })),
    );
  }
  const rows = active(d),
    proofs = rows.flatMap((f) => f.spans);
  const matched = proofs.filter((a) =>
    d.sources.some(
      (s) => s.id === a.sourceId && s.text.slice(a.start, a.end) === a.quote,
    ),
  ).length;
  const actual = rows.map((f) => [f.key, f.status, f.intent, f.value]);
  const labels =
    i === 15
      ? []
      : [
          ...c.initial.filter(
            (r) => !c.updates.some((u) => u[0] === r[0]) || i === 4,
          ),
          ...c.updates.filter((r) => i !== 4 || r[0] !== "site.pages"),
        ];
  const missed = labels.filter(
    ([key, , value, quote, question, intent]) =>
      !rows.some(
        (f) =>
          f.key === key &&
          (!quote ||
            f.spans.some((a) => a.quote.replace(/\s+/g, " ") === quote)) &&
          (i === 5
            ? f.intent === "conflicting"
            : f.value === value &&
              f.status ===
                (!quote ? "Missing" : question ? "Unclear" : "Confirmed") &&
              (!intent || intent === f.intent)),
      ),
  );
  const checklist = tasks(d).map((f) => f.value!),
    rank = questions(d).map((f) => f.key);
  const unsupported = checklist.filter(
    (v) =>
      !work[i].includes(v) ||
      c.forbidden.some((w) => v.toLowerCase().includes(w)),
  );
  const pass =
    matched === proofs.length &&
    rows.every((f) => prove(f, d.sources)) &&
    !missed.length &&
    !unsupported.length &&
    work[i].every((v) => checklist.includes(v)) &&
    JSON.stringify(rank) === JSON.stringify(c.priority) &&
    (i !== 15 || blocked) &&
    (i !== 18 || count === 0);
  report.push({
    case: i + 1,
    pass,
    expected: c.expected,
    actual,
    matched,
    quotes: proofs.length,
    unsupported,
    missed,
    checklist,
    expectedPriority: c.priority,
    rank,
    attempts,
    blocked,
  });
}
writeFileSync(
  "docs/evaluation.json",
  JSON.stringify(
    {
      kind: "Synthetic fixtures, no model",
      date: new Date().toISOString(),
      report,
    },
    null,
    2,
  ),
);
console.log(
  report.filter((r) => r.pass).length,
  "/ 20 passed,",
  report.reduce((n, r) => n + r.matched, 0),
  "matching quotes",
);
for (const r of report)
  if (!r.pass) {
    console.log(r);
    process.exitCode = 1;
  }
