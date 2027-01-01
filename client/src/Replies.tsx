import { useState, useRef, useEffect } from "react";
import {
  active,
  scopeImpact,
  apply,
  compare,
  uid,
  type Base,
  type Finding,
  type Source,
  type Proposal,
} from "shared";
import { Modal, Editor } from "./Editor";
export function Replies({
  answer,
  d,
  mode,
  close,
  commit,
  persist,
}: {
  answer?: Finding;
  d: Base;
  mode: { available: boolean; mode: string };
  close: () => void;
  commit: (next: Base, summary: string) => void;
  persist: (pending: Base["pending"]) => void;
}) {
  const [s, setReply] = useState<Source>(
      d.pending?.reply || { id: uid(), text: "", kind: "reply" },
    ),
    [items, setItems] = useState<Proposal[]>(d.pending?.proposals || []),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [manual, setManual] = useState(false),
    [key, setKey] = useState(answer?.key || "");
  const ref = useRef<AbortController | null>(null);
  function cancel() {
    ref.current?.abort();
    ref.current = null;
    setBusy(false);
  }
  useEffect(() => () => ref.current?.abort(), []);
  const limit = Math.min(
    5000,
    30000 -
      d.sources
        .filter((x) => x.id !== s.id)
        .reduce((n, x) => n + x.text.length, 0),
  );
  function valid() {
    if (s.text.trim() && s.text.length <= limit) return true;
    setError("Enter a reply within the character limit.");
    return false;
  }
  function save(next: Proposal[]) {
    setItems(next);
    persist(next.length ? { reply: s, proposals: next } : undefined);
    setError(next.length ? "" : "No changes found.");
  }
  async function run() {
    if (ref.current || !valid()) return;
    const controller = new AbortController();
    ref.current = controller;
    setBusy(true);
    setError("");
    const body = JSON.stringify({
      language: d.language,
      sources: d.sources,
      currentDecisions: active(d),
      reply: { id: s.id, text: s.text },
      revision: d.revision,
    });
    try {
      if (new Blob([body]).size > 262144)
        return setError(
          "Comparison exceeds 256 KiB. Propose changes manually.",
        );
      const response = await fetch(
        (import.meta.env.VITE_API_BASE_URL || "") + "/api/replies/analyze",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body,
          signal: controller.signal,
        },
      );
      const data = await response.json();
      if (controller.signal.aborted) return;
      if (!response.ok) return setError(data.message);
      if (data.revision === d.revision) save(data.proposals);
    } catch {
      if (!controller.signal.aborted)
        setError("Connection interrupted. Retry or add changes manually.");
    } finally {
      if (ref.current === controller) cancel();
    }
  }
  function manualSave(f: Finding) {
    setManual(false);
    const next = compare(d.revision, active(d), [f], s);
    if (!next.length)
      return setError("No new verified change. Check the selected wording.");
    save([...items.filter((p) => p.decisionKey !== f.key), ...next]);
    setKey("");
  }
  const old = active(d).find((f) => f.key === key);
  return (
    <>
      <Modal title="Add client reply" close={close}>
        <p>
          Remove names, passwords and sensitive details.{" "}
          {mode.available && mode.mode === "live"
            ? "The server checks previous sources and sends the reply and current decisions to Google Gemini. Manual comparison stays local."
            : mode.mode === "fixture"
              ? "Synthetic demo · Known examples only."
              : "Manual comparison stays in this tab."}
        </p>
        {answer && (
          <div className="notice">
            <strong>{answer.label}</strong>
            <p>{answer.question}</p>
          </div>
        )}
        <label>
          Client reply
          <textarea
            rows={4}
            readOnly={busy || !!items.length}
            value={s.text}
            onChange={(e) => setReply({ ...s, text: e.target.value })}
          />
        </label>
        <small>
          {s.text.length} / {limit} · 30,000 total · 256 KiB per comparison
        </small>
        {!items.length &&
          mode.available &&
          (busy ? (
            <button onClick={cancel}>Cancel comparison</button>
          ) : (
            <button className="primary" onClick={run}>
              Compare reply
            </button>
          ))}
        {!busy && (
          <>
            <label>
              Manual comparison
              <select value={key} onChange={(e) => setKey(e.target.value)}>
                <option value="">New decision</option>
                {active(d).map((f) => (
                  <option key={f.id} value={f.key}>
                    {f.label}
                  </option>
                ))}
              </select>
            </label>
            <button onClick={() => valid() && setManual(true)}>
              Propose manually
            </button>
          </>
        )}
        {items.map((p) => {
          const [kind, impact, reason] = scopeImpact(p);
          return (
            <article key={p.id}>
              <strong>
                {p.after.label} ·{" "}
                {
                  {
                    new: "Added",
                    replace: "Modified",
                    exclude: "Removed from scope",
                    conflict: "Conflicting",
                    clarify: "Clarified",
                  }[p.operation]
                }
              </strong>
              <div className="scopeChange">
                <strong>
                  {kind} · {impact} impact
                </strong>
                <p>{reason}</p>
              </div>
              <div className="comparison">
                <div>
                  <small>Current requirement</small>
                  <p>
                    {p.before?.value ||
                      (p.before ? "To be confirmed" : "No previous decision")}
                  </p>
                  {p.before?.spans.map((a, i) => (
                    <blockquote key={i} style={{ whiteSpace: "pre-wrap" }}>
                      {a.quote}
                    </blockquote>
                  ))}
                </div>
                <div className={p.operation}>
                  <small>Proposed change</small>
                  <p>
                    {p.after.value || "To be confirmed"} ({p.after.intent})
                  </p>
                  {p.evidence.map((a, i) => (
                    <blockquote key={i} style={{ whiteSpace: "pre-wrap" }}>
                      {a.quote}
                    </blockquote>
                  ))}
                </div>
              </div>
              <p>{p.after.question}</p>
              <small>{p.conflict}</small>
              <div className="actions">
                {(
                  [
                    "Accept",
                    "Reject",
                    "Leave open",
                    "Keep out of scope",
                    "Clarify",
                  ] as const
                ).map((t) => (
                  <button
                    key={t}
                    disabled={t === "Accept" && p.operation === "conflict"}
                    aria-pressed={p.disposition === t}
                    onClick={() =>
                      save(
                        items.map((x) =>
                          x === p ? { ...x, disposition: t } : x,
                        ),
                      )
                    }
                  >
                    {t}
                  </button>
                ))}
              </div>
              {p.disposition === "Clarify" && (
                <p>
                  {p.after.question ||
                    "Could you confirm whether " +
                      p.after.label +
                      " is required for this release?"}{" "}
                  This will stay open.
                </p>
              )}
              {p.disposition === "Keep out of scope" && (
                <p>
                  The proposed change will be omitted. Existing approved work
                  stays unchanged.
                </p>
              )}
            </article>
          );
        })}
        {busy && (
          <div className="skeleton" role="status">
            Comparing the reply with current decisions…
          </div>
        )}
        {!!items.length && (
          <div className="notice" aria-live="polite">
            {items.filter((p) => p.disposition === "Accept").length} accepted ·{" "}
            {
              items.filter(
                (p) =>
                  p.disposition === "Reject" ||
                  p.disposition === "Keep out of scope",
              ).length
            }{" "}
            omitted ·{" "}
            {
              items.filter(
                (p) =>
                  p.disposition === "Leave open" || p.disposition === "Clarify",
              ).length
            }{" "}
            left open · {items.filter((p) => !p.disposition).length} undecided
          </div>
        )}
        <p role="alert">{error}</p>
        {!!items.length && (
          <div className="actions">
            <button
              onClick={() => {
                save([]);
                setError("");
              }}
            >
              Discard proposals
            </button>
            <button
              className="primary"
              disabled={items.some((x) => !x.disposition)}
              onClick={() => {
                try {
                  const accepted = items.filter(
                    (x) => x.disposition === "Accept",
                  );
                  const next = apply(d, s, items);
                  commit(
                    next,
                    accepted.length
                      ? "Updated " +
                          accepted.map((x) => x.after.label).join(", ") +
                          "."
                      : "No approved decisions changed.",
                  );
                } catch (e) {
                  setError((e as Error).message);
                }
              }}
            >
              Apply choices
            </button>
          </div>
        )}
      </Modal>
      {manual && (
        <Editor
          proposal
          source={s}
          original={
            old
              ? {
                  ...old,
                  evidence: null,
                  value: null,
                  status: "Confirmed",
                  intent: "required",
                }
              : undefined
          }
          close={() => setManual(false)}
          save={manualSave}
          note={() => {}}
        />
      )}
    </>
  );
}
