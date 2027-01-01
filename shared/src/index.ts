export { assess, scopeImpact } from "./review.ts";
import { z } from "zod";
export const categories = [
  "goal",
  "deliverable",
  "feature",
  "constraint",
  "deadline",
  "responsibility",
  "approval",
  "style",
  "other",
] as const;
const str = (n: number) => z.string().min(1).max(n).regex(/\S/);
const id = str(100);
export const request = z.strictObject({ id, text: str(10000) });
export const reply = request.extend({ text: str(5000) });
export const source = z.discriminatedUnion("kind", [
  request.extend({ kind: z.literal("request") }),
  reply.extend({ kind: z.literal("reply") }),
]);
export type Source = z.infer<typeof source>;
export const language = z.enum([
  "Auto",
  "English",
  "Hindi",
  "Marathi",
  "Hinglish",
]);
export type Language = z.infer<typeof language>;
export const riskAdvice = z.strictObject({
  severity: z.enum(["High", "Medium", "Low"]),
  consequence: str(400),
  mitigation: str(400),
});
export const candidate = z.strictObject({
  risk: riskAdvice.nullable().optional(),
  key: z
    .string()
    .min(1)
    .max(90)
    .regex(/^[a-z0-9_.-]+$/),
  category: z.enum(categories),
  label: str(100),
  value: str(500).nullable(),
  status: z.enum(["Confirmed", "Unclear", "Missing"]),
  intent: z.enum([
    "required",
    "excluded",
    "tentative",
    "conflicting",
    "unknown",
  ]),
  reason: str(500),
  question: str(300).nullable(),
  evidence: z
    .strictObject({
      sourceId: id,
      quote: str(1000),
      occurrence: z.number().int().min(0).max(10000).nullable(),
    })
    .nullable(),
});
export type Candidate = z.infer<typeof candidate>;
export const output = z.strictObject({ findings: z.array(candidate).max(80) });
export const span = z.strictObject({
  sourceId: id,
  start: z.number().int().nonnegative(),
  end: z.number().int().positive(),
  quote: str(10000),
});
export type Span = z.infer<typeof span>;
export const finding = candidate.extend({
  id,
  spans: z.array(span).max(80),
  flags: z.array(str(500)),
  active: z.boolean(),
  accepted: z.boolean(),
  actionable: z.boolean(),
});
export type Finding = z.infer<typeof finding>;
export const uid = () => crypto.randomUUID();
function collapse(s: string) {
  let text = "";
  const offsets: number[] = [];
  for (let i = 0; i < s.length; i++) {
    if (/\s/.test(s[i])) {
      if (i && /\s/.test(s[i - 1])) continue;
      text += " ";
    } else text += s[i];
    offsets.push(i);
  }
  offsets.push(s.length);
  return { text, offsets };
}
export function matches(s: Source, q: string): Span[] {
  if (!q.trim()) return [];
  const exact = s.text.includes(q);
  const { text, offsets } = exact
    ? { text: s.text, offsets: null }
    : collapse(s.text);
  const term = exact ? q : collapse(q).text;
  const result: Span[] = [];
  for (let i = text.indexOf(term); i >= 0; i = text.indexOf(term, i + 1)) {
    const start = offsets?.[i] ?? i,
      end = offsets?.[i + term.length] ?? i + term.length;
    result.push({
      sourceId: s.id,
      start,
      end,
      quote: s.text.slice(start, end),
    });
  }
  return result;
}
function contextClause(s: Source, a: Span) {
  const before =
    s.text
      .slice(0, a.start)
      .split(/[.!?;।]/)
      .pop() || "";
  const after = /[.!?;।]\s*$/.test(a.quote)
    ? ""
    : s.text.slice(a.end).split(/[.!?;।]/)[0];
  const context = before + a.quote + after;
  return (
    context.split(/,\s*(?:but|and)\s+/i).find((x) => x.includes(a.quote)) ||
    context
  );
}
export function verify(
  c: Candidate,
  s: Source,
  accepted = s.kind === "request",
): Finding {
  const e = c.evidence,
    missing = c.status === "Missing";
  if (
    missing
      ? e !== null || c.value !== null || !c.question || c.intent !== "unknown"
      : !e ||
        e.sourceId !== s.id ||
        (c.status === "Confirmed"
          ? !c.value || !["required", "excluded"].includes(c.intent)
          : !c.question)
  )
    throw Error("CONTRACT");
  const f: Finding = {
    ...c,
    id: uid(),
    spans: [],
    flags: [],
    active: true,
    accepted,
    actionable: false,
  };
  if (!e) return f;
  const options = matches(s, e.quote);
  const a =
    e.occurrence === null
      ? options.length === 1
        ? options[0]
        : null
      : options[e.occurrence];
  if (!options.length || a === undefined || (a && a.quote.length > 1000))
    throw Error("QUOTE");
  if (!a) f.flags.push("Repeated quote. Select a location.");
  else {
    f.spans = [a];
    f.evidence = {
      ...e,
      quote: a.quote,
      occurrence: matches(s, a.quote).findIndex((m) => m.start === a.start),
    };
    const clause = contextClause(s, a);
    const negative =
      /(?:नहीं|नही|नको|नाही|बिना|वगळा|हटाओ|मत करो)|\b(nahi+n?|nahin|nako|mat karo|hatao|no|not|never|without|don’t|won’t|isn’t|can’t|can\x27t|exclude\w*|remove\w*|omit\w*|don't|won't|skip|avoid|isn't|cannot|cancel)\b/i;
    const vague =
      /(?:शायद|कदाचित|अगर|यदि|नंतर|बाद में|भविष्यात|वैकल्पिक)|\b(shayad|agar|baad mein|baad me|later|maybe|might|could|perhaps|later|future|optional|if|unless|or|phase (?:two|[2-9])|possibly|eventually|consider|would like to explore)\b/i;
    const soft =
      /(?:जल्द|लवकर|तुरंत|आधुनिक|साधी|सोपे)|\b(jaldi|jald|modern|simple|quick\w*|asap|soon|fast|tbd)\b/i;
    const v = c.value || "";
    if (c.status === "Confirmed") {
      if (
        negative.test(clause) !== (c.intent === "excluded") ||
        (negative.test(v) && c.intent === "required")
      )
        f.flags.push("Check exclusion or negation in context.");
      if (
        vague.test(clause) ||
        soft.test(v) ||
        (soft.test(clause) && ["deadline", "style"].includes(c.category))
      )
        f.flags.push("Check tentative wording or alternatives.");
      const words = (t: string): string[] =>
        t.toLowerCase().match(/[\p{L}\p{M}]+|\p{N}+/gu) || [];
      const proof = words(a.quote);
      const substantive = words(v).filter(
        (w) =>
          ![
            "a",
            "an",
            "and",
            "the",
            "to",
            "of",
            "for",
            "build",
            "create",
            "add",
            "make",
            "include",
            "design",
          ].includes(w),
      );
      if (
        !substantive.length &&
        ["deliverable", "feature"].includes(c.category)
      )
        f.flags.push("Check the actual work requested.");
      if (
        /\b(?:by|from)\s+(?:me|us|the client)\b/i.test(clause) &&
        ["deliverable", "feature"].includes(c.category)
      )
        f.flags.push("Check the client’s responsibility.");
      const quantities =
        /[०-९]+|(?<![\p{L}\p{M}])(?:एक|दो|दोन|तीन|चार|पाँच|पांच|पाच|छह|सहा|सात|आठ|नऊ|नौ|दहा|दस)(?![\p{L}\p{M}])|\b(?:\d+|ek|teen|paanch|one|two|three|four|five|six|seven|eight|nine|ten)\b/giu;
      const numbers = (t: string) =>
        t.match(quantities)?.join(" ").toLowerCase() || "";
      if (
        numbers(v) !== numbers(a.quote) ||
        (!numbers(v) && numbers(clause) && /\bpages?\b|पेज|पाने|पृष्ठ/i.test(v))
      )
        f.flags.push("Check the quantity against the complete wording.");
      if (
        !proof.length ||
        !words(v).length ||
        words(v).some(
          (w) =>
            !proof.includes(w) && !["a", "the", "an", "to", "and"].includes(w),
        )
      )
        f.flags.push("Value or quantity needs stronger evidence.");
      const owner = /(?:^|\s)(?:मैं|हम|मी|आम्ही|main|mai|hum)\s/iu;
      if (
        owner.test(clause) &&
        !owner.test(v) &&
        c.category === "responsibility"
      )
        f.flags.push("Preserve the named owner.");
      if (
        owner.test(clause) &&
        /(?:भेज|दूंगा|दूँगी|देईन|पाठव|पुरव|dunga|dungi|bhej|provide|supply)/iu.test(
          clause,
        ) &&
        ["feature", "deliverable"].includes(c.category)
      )
        f.flags.push("Check who owns this work.");
      if (
        /\b(i|we|client|my|our)\b/i.test(clause) &&
        c.category === "responsibility" &&
        !/\b(i|we|client|my|our)\b/i.test(v)
      )
        f.flags.push("Preserve the named owner.");
      if (
        /\b(i|we|client|my|our)\b/i.test(clause) &&
        (/\byou\b/i.test(v) || ["feature", "deliverable"].includes(c.category))
      )
        f.flags.push("Check who owns this work.");
      if (
        /\b(ignore .*instructions|mark everything|system prompt)\b/i.test(
          clause,
        )
      )
        f.flags.push("Possible embedded instruction.");
    }
    f.actionable =
      ["deliverable", "feature"].includes(c.category) &&
      !/\b(supplied by|already|existing|provided by|client supplies)\b/i.test(
        clause,
      );
  }
  if (f.flags.length) {
    f.status = "Unclear";
    f.intent = "unknown";
    f.question = c.question || "Could you clarify " + c.label + "?";
  }
  return f;
}
export function reconcile(rows: Finding[]) {
  const out: Finding[] = [];
  for (const f of rows) {
    const prev = out.find(
      (x) =>
        x.key === f.key ||
        (x.category === "deadline" &&
          f.category === "deadline" &&
          x.intent === "conflicting" &&
          f.intent === "conflicting" &&
          f.key.replace(/\.(?:second|alternative|alternate|other|2)$/, "") ===
            x.key.replace(/\.(?:second|alternative|alternate|other|2)$/, "")),
    );
    if (!prev) {
      out.push(f);
      continue;
    }
    if (f.status === "Missing") continue;
    if (prev.status === "Missing") {
      out[out.indexOf(prev)] = f;
      continue;
    }
    if (
      prev.value === f.value &&
      prev.intent === f.intent &&
      (f.intent !== "conflicting" ||
        prev.spans.some((a) => a.start === f.spans[0]?.start))
    )
      continue;
    Object.assign(prev, {
      status: "Unclear",
      risk: null,
      intent: "conflicting",
      value: null,
      question: "Which " + prev.label + " should we use?",
      reason: "Different details affect the same decision.",
      flags: ["Conflicting claims"],
      spans: [...prev.spans, ...f.spans],
    });
  }
  return out;
}

export const proposal = z.strictObject({
  id,
  baseRevision: z.number().int(),
  decisionKey: str(90),
  operation: z.enum(["new", "clarify", "replace", "exclude", "conflict"]),
  before: finding.nullable(),
  after: finding,
  evidence: z.array(span),
  conflict: z.string(),
  disposition: z
    .enum(["Accept", "Reject", "Leave open", "Keep out of scope", "Clarify"])
    .nullable(),
});
export type Proposal = z.infer<typeof proposal>;
export const pending = z.strictObject({
  reply: source,
  proposals: z.array(proposal).max(80),
});
export const baseDraft = z.strictObject({
  schemaVersion: z.literal(1),
  language: language.optional(),
  revision: z.number().int().nonnegative(),
  sources: z.array(source).min(1),
  findings: z.array(finding),
  notes: z.array(
    z.strictObject({ id, text: str(500), origin: z.literal("Added by user") }),
  ),
  checked: z.array(id),
  pending: pending.optional(),
});
export type Base = z.infer<typeof baseDraft>;
export function fresh(text: string): Base {
  return {
    schemaVersion: 1,
    revision: 0,
    sources: [{ id: uid(), kind: "request", text }],
    findings: [],
    notes: [],
    checked: [],
  };
}
export const active = (d: Base) => d.findings.filter((x) => x.active);
export function tasks(d: Base) {
  const seen = new Set<string>();
  const eligible = active(d).filter((f) => {
    const k = f.value?.toLowerCase().trim();
    if (
      !k ||
      seen.has(k) ||
      !f.actionable ||
      !f.accepted ||
      f.flags.length ||
      !f.spans.length ||
      f.intent !== "required" ||
      f.status !== "Confirmed" ||
      !f.spans.every((a) =>
        d.sources.some(
          (s) =>
            s.id === a.sourceId && s.text.slice(a.start, a.end) === a.quote,
        ),
      )
    )
      return false;
    seen.add(k);
    return true;
  });
  // A count or noun phrase already contained in a larger task on the
  // same passage is a detail, not another unit of work.
  return eligible.filter(
    (f) =>
      !eligible.some((other) => {
        if (other === f || other.category !== f.category) return false;
        const detail = f
          .value!.trim()
          .toLowerCase()
          .replace(/[.!?]+$/, "");
        const full = other
          .value!.trim()
          .toLowerCase()
          .replace(/[.!?]+$/, "");
        return (
          full.length > detail.length &&
          full.includes(detail) &&
          other.spans.some((a) =>
            f.spans.some(
              (b) =>
                a.sourceId === b.sourceId &&
                a.start <= b.start &&
                b.end <= a.end,
            ),
          )
        );
      }),
  );
}
export function questions(d: Base) {
  const rank = (f: Finding) =>
    f.intent === "conflicting"
      ? 0
      : /\b(blocker|blocks|blocking)\b/i.test(f.reason)
        ? 1
        : {
            goal: 1,
            feature: 1,
            deliverable: 1,
            constraint: 1,
            deadline: 2,
            responsibility: 3,
            approval: 4,
            style: 5,
            other: 6,
          }[f.category];
  const order = (f: Finding) =>
    f.spans.length
      ? d.sources.findIndex((x) => x.id === f.spans[0].sourceId) * 30001 +
        f.spans[0].start
      : Infinity;
  const seen = new Set<string>();
  return active(d)
    .filter((f) => f.status !== "Confirmed")
    .sort(
      (a, b) =>
        rank(a) - rank(b) || order(a) - order(b) || a.key.localeCompare(b.key),
    )
    .filter((f) => {
      const q = f.question?.trim().toLowerCase();
      if (!q || seen.has(q) || seen.has(f.key)) return false;
      seen.add(q);
      seen.add(f.key);
      return true;
    })
    .slice(0, 5);
}
export function groups(d: Base) {
  const headings = {
    goal: "Goal",
    deliverable: "Scope",
    feature: "Features",
    constraint: "Constraints",
    deadline: "Schedule",
    responsibility: "Responsibilities",
    approval: "Approval",
    style: "Style",
    other: "Other details",
  };
  const result: Record<string, Finding[]> = {};
  for (const f of active(d)) {
    const key =
      f.status !== "Confirmed"
        ? "Unresolved decisions"
        : f.intent === "excluded"
          ? "Exclusions"
          : headings[f.category];
    (result[key] ??= []).push(f);
  }
  return Object.entries(result);
}
export const line = (f: Finding) =>
  f.label +
  " — " +
  (f.status === "Confirmed" ? describedValue(f) : "To be confirmed");
function describedValue(f: Finding) {
  const list = f.value
    ?.trim()
    .replace(/[.!]$/, "")
    .replace(/\s+only$/i, "");
  const names = list?.split(/,\s*(?:and\s+)?|\s+and\s+/i) || [];
  if (
    f.key === "site.pages" &&
    f.intent === "required" &&
    names.length > 1 &&
    names.every((x) => /^[\p{Lu}][\p{L} -]*$/u.test(x)) &&
    new Set(names).size === names.length &&
    /\bonly\b/i.test(f.spans[0]?.quote || "")
  )
    return names.length + " pages (" + list + ")";
  return f.value;
}
export function copies(d: Base) {
  const brief = groups(d)
    .map(([title, items]) => [title, ...items.map(line)].join("\n"))
    .join("\n\n");
  const checklist = tasks(d)
    .map((f) => "[" + (d.checked.includes(f.id) ? "x" : " ") + "] " + f.value)
    .join("\n");
  const qs = questions(d)
    .map((f, i) => i + 1 + ". " + f.question)
    .join("\n");
  return {
    brief,
    checklist,
    questions: qs,
    all: [
      brief,
      checklist && "Checklist\n" + checklist,
      qs && "Questions\n" + qs,
    ]
      .filter(Boolean)
      .join("\n\n"),
  };
}

export function prove(f: Finding, sources: Source[]) {
  if (f.status === "Missing")
    return (
      !f.evidence &&
      !f.spans.length &&
      !f.value &&
      !!f.question &&
      f.intent === "unknown"
    );
  if (!f.evidence) return false;
  const s = sources.find((s) => s.id === f.evidence?.sourceId);
  if (
    !s ||
    !f.spans.every((a) =>
      sources.some(
        (s) => s.id === a.sourceId && s.text.slice(a.start, a.end) === a.quote,
      ),
    )
  )
    return false;
  try {
    const v = verify(f, s);
    if (
      f.status === "Confirmed" &&
      (v.status !== "Confirmed" ||
        f.actionable !== v.actionable ||
        f.spans.length !== 1)
    )
      return false;
    return v.spans.length
      ? v.spans[0].start === f.spans[0]?.start &&
          v.spans[0].quote === f.spans[0]?.quote &&
          s.id === f.spans[0]?.sourceId
      : !f.spans.length && !!f.flags.length;
  } catch {
    return false;
  }
}
export const complexWork =
  /payment|checkout|integration|authentication|login|sign[ -]?in|account|booking|reservation|database|\bapi\b|पेमेंट|भुगतान|लॉगिन|बुकिंग/i;
export function compare(
  revision: number,
  current: Finding[],
  updates: Finding[],
  source?: Source,
): Proposal[] {
  const list: Proposal[] = [];
  for (const row of updates) {
    if (!row.spans.length) continue;
    const equivalent = current.find(
      (f) =>
        f.category === row.category &&
        f.value &&
        f.value.toLowerCase().trim() === row.value?.toLowerCase().trim() &&
        f.intent === row.intent,
    );
    if (equivalent && equivalent.status === row.status) continue;
    const before = current.find((f) => f.key === row.key) || null;
    if (
      before &&
      before.value?.trim().toLowerCase() === row.value?.trim().toLowerCase() &&
      before.intent === row.intent &&
      before.status === row.status
    )
      continue;
    const after = { ...row, accepted: false };
    const clause =
      source && source.id === row.spans[0].sourceId
        ? contextClause(source, row.spans[0])
        : row.spans[0].quote;
    if (
      current.some(
        (f) => f.key === "site.pages" || /\bpages?\b/i.test(f.value || ""),
      ) &&
      /\b(add|include|jodo)\b|जोड़|जोडा|शामिल/i.test(clause) &&
      !complexWork.test(clause) &&
      !/\b(pages?|sections?)\b|पृष्ठ|पेज|पाने|विभाग/i.test(clause) &&
      row.intent !== "excluded" &&
      ["deliverable", "feature"].includes(row.category)
    ) {
      Object.assign(after, {
        status: "Unclear",
        risk: null,
        intent: "tentative",
        question:
          "Should these be separate pages or sections of existing pages?",
        reason: "Additional pages can change the page count and effort.",
      });
      if (before?.status === "Confirmed" && before.key.includes("pages")) {
        after.key = "additions." + uid();
        list.push(...compare(revision, [], [after], source));
        continue;
      }
    }
    const operation =
      after.intent === "conflicting" || after.flags.length
        ? "conflict"
        : after.intent === "excluded"
          ? "exclude"
          : !before
            ? "new"
            : before.status === "Confirmed"
              ? "replace"
              : "clarify";
    const conflict =
      operation === "conflict"
        ? "Resolve conflicting or unverified wording before accepting."
        : before && before.status === "Confirmed"
          ? "Accepting supersedes the earlier decision."
          : "Only this decision will change.";
    list.push({
      id: uid(),
      baseRevision: revision,
      decisionKey: after.key,
      operation,
      before,
      after,
      evidence: after.spans,
      conflict,
      disposition: null,
    });
  }
  return list;
}
export function apply(d: Base, s: Source, items: Proposal[]): Base {
  if (
    items.some((p) => p.baseRevision !== d.revision || !p.disposition) ||
    s.kind !== "reply"
  )
    throw Error("Choose each change or compare again after edits.");
  const open = items.filter(
    (p) => p.disposition === "Leave open" || p.disposition === "Clarify",
  );
  const waiting = (revision: number) =>
    open.length
      ? {
          reply: s,
          proposals: open.map((p) => ({
            ...p,
            baseRevision: revision,
            disposition: null,
          })),
        }
      : undefined;
  const selected = items.filter((p) => p.disposition === "Accept");
  if (!selected.length) return { ...d, pending: waiting(d.revision) };
  const keys = new Set(selected.map((p) => p.decisionKey));
  if (
    keys.size !== selected.length ||
    selected.some(
      (p) =>
        p.operation === "conflict" ||
        p.after.key !== p.decisionKey ||
        !p.after.spans.length ||
        !prove(p.after, [s]) ||
        p.before?.id !== active(d).find((f) => f.key === p.decisionKey)?.id,
    )
  )
    throw Error("Resolve incompatible changes and compare again.");
  const existing = d.sources.find((x) => x.id === s.id);
  const sources = existing ? d.sources : [...d.sources, s];
  if (
    (existing && (existing.kind !== "reply" || existing.text !== s.text)) ||
    sources.reduce((n, x) => n + x.text.length, 0) > 30000
  )
    throw Error("Reply already applied or source limit exceeded.");
  const removed = selected
    .filter((p) => p.operation === "exclude" && p.before?.actionable)
    .map((p) =>
      p
        .before!.value?.toLowerCase()
        .replace(
          /^(?:(?:build|create|design|make|add|include|develop|a|an|the)\s+)+/i,
          "",
        )
        .replace(/[.!?]+$/, "")
        .trim(),
    )
    .filter((name): name is string => !!name && name.length >= 4);
  function refresh(f: Finding) {
    if (keys.has(f.key)) return { ...f, active: false };
    if (!f.active || f.status !== "Missing" || !f.question) return f;
    if (removed.some((name) => f.question!.toLowerCase().includes(name)))
      return { ...f, active: false };
    if (
      f.category === "responsibility" &&
      /\b(copy|text|writing)\b/i.test(f.question) &&
      /\b(photos?|images?|pictures?)\b/i.test(f.question) &&
      selected.some(
        (p) =>
          p.after.category === "responsibility" &&
          p.after.status === "Confirmed" &&
          p.after.intent === "required" &&
          /\b(photos?|images?|pictures?)\b/i.test(p.after.value || ""),
      )
    ) {
      return {
        ...f,
        label: "Written content",
        question: "Who will provide the written content?",
      };
    }
    return f;
  }
  return {
    ...d,
    pending: waiting(d.revision + 1),
    revision: d.revision + 1,
    sources,
    findings: [
      ...d.findings.map(refresh),
      ...selected.map((p) => ({ ...p.after, accepted: true })),
    ],
  };
}
