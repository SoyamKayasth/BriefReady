import {
  candidate,
  verify,
  type Candidate,
  type Source,
  type Finding,
} from "shared";

// For tasks the model explicitly confirmed, remove only separable vague
// modifiers. All other checks (including the whole clause) still apply.
const style = /\b(?:modern|simple)\b/gi;
const timing = /\b(?:soon|quickly|asap)\b/gi;
const concrete =
  /\b(?:website|site|app|application|design|logo|interface|page|portal|store|dashboard|form)\b/i;
export function separateModifiers(c: Candidate): Candidate {
  if (
    c.category !== "deliverable" ||
    c.intent !== "required" ||
    c.status !== "Confirmed" ||
    !c.value ||
    !concrete.test(c.value)
  )
    return c;
  const value = c.value
    .replace(style, "")
    .replace(timing, "")
    .replace(/\s+/g, " ")
    .replace(/\s+([.,!?])/g, "$1")
    .replace(/\ba (app|application|interface)\b/gi, "an $1")
    .trim();
  return value !== c.value ? candidate.parse({ ...c, value }) : c;
}

// An explicit supply statement establishes availability, not an owner's identity.
function suppliedAssets(input: Finding[], source: Source) {
  const phrase = source.text.match(
    /\bwith ((?:supplied|provided) (?:text|copy|images|photos)(?: and (?:text|copy|images|photos))?)\b/i,
  );
  if (
    !phrase ||
    input.length >= 80 ||
    /\b(?:if|unless|not|maybe|without)\b/i.test(source.text)
  )
    return input;
  const quote = phrase[1];
  const covers = (text: string) => {
    const words = /\b(?:copy|copywriting|text|written)\b/i;
    const pictures = /\b(?:photos?|images?|pictures?)\b/i;
    const kinds = [words, pictures].filter((pattern) => pattern.test(text));
    return kinds.length > 0 && kinds.every((pattern) => pattern.test(quote));
  };
  const fact = verify(
    candidate.parse({
      key: "content.supplied",
      category: "constraint",
      label: "Supplied materials",
      value: quote,
      status: "Confirmed",
      intent: "required",
      reason: "The request specifies supplied materials.",
      question: null,
      evidence: { sourceId: source.id, quote, occurrence: null },
    }),
    source,
  );
  if (fact.status !== "Confirmed") return input;
  const rows = input.filter(
    (f) =>
      !(
        f.status === "Missing" &&
        f.category === "responsibility" &&
        covers(f.question || "") &&
        /\b(?:provide|providing|supply|supplying|responsible|source)\b/i.test(
          f.question || "",
        )
      ),
  );
  if (
    !rows.some(
      (f) =>
        f.key === fact.key ||
        (f.status === "Confirmed" &&
          f.value?.toLowerCase().includes(quote.toLowerCase())),
    )
  )
    rows.push(fact);
  return rows;
}

// Supply questions only for unaddressed dimensions of a new product.
// These rules never create a confirmed task or promote a missing decision.
export function reviewCoverage(input: Finding[], s: Source) {
  const website =
    /\b(?:websites?|sites?|web|pages?|homepages?|landing|webpages?)\b/i.test(
      s.text,
    );
  const rows = suppliedAssets(input, s).filter(
    (f) =>
      website ||
      f.status !== "Missing" ||
      !(
        f.key === "site.pages" ||
        /\b(?:websites?|pages?)\b/i.test(f.question || "")
      ),
  );
  const request = s.text.match(
    /^[^\p{L}\d]*(?:build|create|develop|design|make)\s+(?:a|an|the)\s+(?:(?:modern|simple|new|responsive|mobile|web)\s+)*(website|site|app|application)\b/iu,
  );
  if (!request) return rows;
  const app = /^app/i.test(request[1]);
  const gap = (
    key: string,
    category: Candidate["category"],
    label: string,
    question: string,
    reason: string,
    quote?: string,
  ) => {
    if (rows.length >= 80 || rows.some((r) => r.key === key)) return;
    const c = candidate.parse({
      key,
      category,
      label,
      question,
      reason,
      status: quote ? "Unclear" : "Missing",
      intent: quote ? "tentative" : "unknown",
      value: quote ?? null,
      evidence: quote ? { sourceId: s.id, quote, occurrence: null } : null,
    });
    rows.push(verify(c, s));
  };
  const has = (pattern: RegExp) =>
    rows.some((f) => pattern.test([f.label, f.question, f.key].join(" ")));
  if (!app && !has(/\bpages?\b/i) && !/\bpages?\b/i.test(s.text))
    gap(
      "site.pages",
      "deliverable",
      "Pages",
      "Which pages should be included?",
      "The page list determines design and build effort.",
    );
  if (
    !rows.some((f) => f.category === "feature") &&
    !has(/\b(features?|functionality)\b/i)
  )
    gap(
      app ? "app.features" : "site.features",
      "feature",
      "Functionality",
      "What should users be able to do at launch?",
      "The required interactions determine implementation and testing time.",
    );
  if (
    !app &&
    !rows.some((f) => f.category === "responsibility") &&
    !/\b(content|copy|images?|photos?|text)\b/i.test(s.text)
  )
    gap(
      "content.owner",
      "responsibility",
      "Content owner",
      "Who will supply the content?",
      "Content creation can change the workload.",
    );
  if (
    !rows.some((f) => f.category === "approval") &&
    !/\b(approv\w*|sign.off)\b/i.test(s.text)
  )
    gap(
      "approval.criteria",
      "approval",
      "Approval",
      "How will the finished work be approved?",
      "Acceptance criteria determine review and revision effort.",
    );
  const modifier = request[0].match(style)?.[0];
  if (modifier && !rows.some((f) => f.category === "style" && f.spans.length))
    gap(
      "style.direction",
      "style",
      "Style",
      "Which examples illustrate the design you want?",
      "Design direction affects revisions.",
      modifier,
    );
  const time = s.text.match(timing)?.[0];
  if (time && !rows.some((f) => f.category === "deadline" && f.spans.length)) {
    const existing = rows.find(
      (f) =>
        f.status !== "Missing" &&
        f.status === "Unclear" &&
        f.category === "constraint" &&
        f.spans.some((a) => a.quote.includes(time)),
    );
    if (existing)
      Object.assign(existing, {
        category: "deadline",
        question: "What is the target launch date?",
      });
    else
      gap(
        "timing.target",
        "deadline",
        "Timing",
        "What is the target launch date?",
        "Timing affects scheduling.",
        time,
      );
  }
  return rows.filter(
    (f) =>
      !(
        time &&
        f.category === "deadline" &&
        f.status === "Missing" &&
        rows.some((x) => x.category === "deadline" && x.spans.length)
      ),
  );
}
