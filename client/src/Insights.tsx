import { useState } from "react";
import { copies, type assess, type Base, type Span } from "shared";
import { Modal } from "./Editor";
import { downloadBrief } from "./documents";

export function ReviewInsights({
  data,
  show,
}: {
  data: ReturnType<typeof assess>;
  show: (a: Span) => void;
}) {
  return (
    <section className="insights">
      <h2>Brief completeness · {data.score}/100</h2>
      <p>
        Each area averages its decisions. Verified decisions earn full points,
        unclear ones earn half. Missing, flagged, conflicting and unassessed
        items earn zero. Always check blockers before committing.
      </p>
      {data.breakdown.map((r) => (
        <div key={r.key} className="scoreRow">
          <div>
            <strong>{r.label}</strong>
            <small>{r.status}</small>
          </div>
          <progress aria-label={r.label} value={r.points} max={r.weight} />
          <strong>
            {r.points}/{r.weight}
          </strong>
        </div>
      ))}
      <h3>Critical blockers · {data.blockers.length}</h3>
      {data.blockers.length > 0 && (
        <ul>
          {data.blockers.map((f) => (
            <li key={f.id}>{f.label}</li>
          ))}
        </ul>
      )}
      <h2>Risks · {data.risks.length}</h2>
      <p>Internal guidance only. Unassessed areas may still contain risks.</p>
      {data.risks.map(
        ({ finding: f, ai, severity, consequence, mitigation }) => (
          <article key={f.id}>
            <small>
              <strong className={"severity " + severity}>{severity}</strong>
              {ai ? "Gemini suggestion" : "Local review rule"}
            </small>
            <h3>{f.label}</h3>
            <p>{consequence}</p>
            <p>
              <strong>Next step</strong> {mitigation}
            </p>
            <div className="actions">
              {f.spans.length ? (
                f.spans.map((a, i) => (
                  <button key={i} onClick={() => show(a)}>
                    View evidence {i + 1}
                  </button>
                ))
              ) : (
                <small>
                  {f.status === "Missing"
                    ? "Missing information"
                    : "Verify the source in Findings"}
                </small>
              )}
            </div>
          </article>
        ),
      )}
    </section>
  );
}
export function ExportMenu({ draft }: { draft: Base }) {
  const [open, setOpen] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(false);
  const preview = copies(draft).all;
  async function download(format: "pdf" | "docx") {
    setBusy(true);
    setError(false);
    try {
      await downloadBrief(draft, format);
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <button
        disabled={!preview || busy}
        onClick={() => {
          setOpen(true);
          setError(false);
        }}
      >
        Export
      </button>
      {open && (
        <Modal title="Export brief" close={() => setOpen(false)}>
          <p>Review your client copy. Files are created on this device.</p>
          <textarea
            aria-label="Export preview"
            rows={10}
            readOnly
            value={preview}
          />
          <div className="actions">
            <button
              className="primary"
              disabled={busy}
              onClick={() => download("pdf")}
            >
              Download PDF
            </button>
            <button disabled={busy} onClick={() => download("docx")}>
              Download Word
            </button>
          </div>
          {busy && <p role="status">Preparing document…</p>}
          {error && (
            <p role="alert">
              Could not create the file. Retry or use Copy all.
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
