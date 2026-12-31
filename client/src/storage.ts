import { baseDraft, prove, type Base } from "shared";
const key = "briefready.v1";
export function load(): Base | null {
  const raw = localStorage.getItem(key);
  if (raw === null) return null;
  const d = baseDraft.parse(JSON.parse(raw));
  if (
    d.sources.reduce((n, s) => n + s.text.length, 0) > 30000 ||
    d.sources.some((s, i) => s.kind !== (i ? "reply" : "request")) ||
    new Set(d.sources.map((s) => s.id)).size !== d.sources.length ||
    new Set(d.findings.map((f) => f.id)).size !== d.findings.length ||
    d.findings.some((f) => !f.accepted || !prove(f, d.sources))
  )
    throw Error();
  const p = d.pending;
  if (
    p &&
    (p.reply.kind !== "reply" ||
      p.proposals.some(
        (x) =>
          !prove(x.after, [p.reply]) ||
          (x.before && !prove(x.before, d.sources)),
      ))
  )
    throw Error();
  return d;
}
export function store(d: Base) {
  localStorage.setItem(key, JSON.stringify(baseDraft.parse(d)));
}
export function discard() {
  localStorage.removeItem(key);
}
