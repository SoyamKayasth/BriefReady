import {
  active,
  prove,
  complexWork,
  type Base,
  type Finding,
  type Proposal,
} from "./index.ts";
const rubric = [
  ["goal", "Objective", 15],
  ["deliverable", "Deliverables", 20],
  ["feature", "Features", 20],
  ["deadline", "Schedule", 15],
  ["responsibility", "Ownership", 15],
  ["approval", "Approval", 15],
] as const;
const critical = (f: Finding) =>
  f.intent === "conflicting" ||
  ["feature", "deliverable", "deadline", "responsibility"].includes(f.category);
export function assess(d: Base) {
  const decisions = active(d).filter((f) => f.accepted);
  const verified = new Set(decisions.filter((f) => prove(f, d.sources)));
  const credit = (f: Finding) =>
    !verified.has(f) ||
    f.flags.length ||
    f.intent === "conflicting" ||
    f.status === "Missing"
      ? 0
      : f.status === "Confirmed"
        ? 1
        : 0.5;
  const breakdown = rubric.map(([key, label, weight]) => {
    const rows = decisions.filter((f) => f.category === key);
    const points = rows.length
      ? Math.round(
          (10 * weight * rows.reduce((n, f) => n + credit(f), 0)) / rows.length,
        ) / 10
      : 0;
    const status = !rows.length
      ? "Unassessed"
      : rows.every((f) => credit(f) === 1)
        ? "Confirmed"
        : rows.every((f) => f.status === "Missing")
          ? "Missing"
          : "Needs review";
    return { key, label, points, weight, status };
  });
  const blockers = decisions.filter((f) => critical(f) && credit(f) < 1);
  const risks = decisions
    .flatMap((f) => {
      const ai =
        verified.has(f) &&
        !f.flags.length &&
        (f.status === "Missing" || f.spans.length)
          ? f.risk
          : null;
      if (!ai && credit(f) === 1) return [];
      const severity =
        critical(f) && credit(f) < 1
          ? "High"
          : (ai?.severity ?? (f.category === "style" ? "Low" : "Medium"));
      return [
        {
          finding: f,
          severity,
          ai: !!ai,
          consequence: ai?.consequence || f.flags.join(" ") || f.reason,
          mitigation:
            ai?.mitigation ||
            f.question ||
            "Check the source and confirm the intended meaning.",
        },
      ];
    })
    .sort(
      (a, b) =>
        ["High", "Medium", "Low"].indexOf(a.severity) -
        ["High", "Medium", "Low"].indexOf(b.severity),
    );
  return {
    score: Math.round(breakdown.reduce((n, r) => n + r.points, 0) * 10) / 10,
    breakdown,
    blockers,
    risks,
  };
}
export function scopeImpact(p: Proposal) {
  const f = p.after,
    work = ["feature", "deliverable"].includes(f.category),
    old = p.before;
  const value = f.value || f.spans.map((x) => x.quote).join(" ");
  const high =
    complexWork.test(value + " " + f.key) || /\d|pages?|पेज|पाने/i.test(value);
  if (p.operation === "conflict")
    return [
      "Conflict",
      "High",
      "Resolve the evidence before changing the brief.",
    ];
  if (f.intent === "excluded")
    return [
      "Removal",
      work ? "Medium" : "Low",
      "Check any work that depends on the excluded item.",
    ];
  if (f.status !== "Confirmed")
    return [
      "Needs clarification",
      work ? "High" : "Medium",
      "Confirm the intended scope before committing work.",
    ];
  if (work) {
    if (old?.intent === "excluded")
      return [
        "Reopened exclusion",
        "High",
        "Previously excluded work would enter scope.",
      ];
    if (old?.status === "Confirmed")
      return [
        "Scope change",
        high ? "High" : "Medium",
        "This replaces approved work and may require rework.",
      ];
    if (old && p.operation === "clarify" && !complexWork.test(value))
      return [
        "Scope clarification",
        "Medium",
        "This fills an open scope decision. Check the effort before accepting.",
      ];
    return [
      "Additional scope",
      high ? "High" : "Medium",
      high
        ? "Additional implementation and testing may affect delivery."
        : "Check the extra design, build and review effort.",
    ];
  }
  if (f.category === "deadline")
    return [
      "Schedule change",
      "High",
      "Check dependencies and availability against the new date.",
    ];
  if (f.category === "responsibility")
    return [
      "Ownership update",
      "Low",
      "Verify who supplies the materials and when.",
    ];
  return [
    "Clarification",
    "Low",
    "Review this detail against the existing agreement.",
  ];
}
