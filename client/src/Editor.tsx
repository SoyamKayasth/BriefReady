import { useEffect, useRef, useState, type ReactNode } from "react";
import { X } from "lucide-react";
import {
  matches,
  categories,
  candidate,
  verify,
  uid,
  type Finding,
  type Source,
  type Candidate,
} from "shared";
export function Modal({
  title,
  close,
  children,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!,
      previous = document.activeElement as HTMLElement;
    el.showModal();
    return () => {
      el.close();
      previous?.focus();
    };
  }, []);
  return (
    <dialog aria-label={title} ref={ref} onCancel={close}>
      <div className="bar">
        <h2>{title}</h2>
        <button aria-label="Close" onClick={close}>
          <X />
        </button>
      </div>
      {children}
    </dialog>
  );
}
export function Editor({
  source,
  original,
  initial = "",
  close,
  save,
  note,
  proposal = false,
}: {
  source: Source;
  original?: Finding;
  initial?: string;
  close: () => void;
  save: (f: Finding) => void;
  note: (text: string) => void;
  proposal?: boolean;
}) {
  const [label, setLabel] = useState(original?.label || ""),
    [category, setCategory] = useState<Candidate["category"]>(
      original?.category || "deliverable",
    ),
    [value, setValue] = useState(original?.value || initial),
    [quote, setQuote] = useState(initial || original?.evidence?.quote || ""),
    [occ, setOcc] = useState<number | null>(
      initial ? null : (original?.evidence?.occurrence ?? null),
    ),
    [status, setStatus] = useState(
      original?.intent === "excluded"
        ? "Excluded"
        : original?.status || "Confirmed",
    ),
    [question, setQuestion] = useState(original?.question || ""),
    [reason, setReason] = useState(original?.reason || ""),
    [error, setError] = useState("");
  const options = matches(source, quote),
    missing = status === "Missing",
    unresolved = missing || status === "Unclear",
    personal = status === "Personal note";
  return (
    <Modal
      title={
        proposal ? "Propose a change" : original ? "Edit detail" : "Add detail"
      }
      close={close}
    >
      <form
        onSubmit={(ev) => {
          ev.preventDefault();
          if (personal) {
            if (value.trim()) note(value);
            return;
          }
          const selected = options.length === 1 ? 0 : occ;
          if (!missing && (selected === null || !options[selected]))
            return setError("Choose an exact passage or save a personal note.");
          const result = candidate.safeParse({
            key: original?.key || uid(),
            category,
            label,
            value: missing ? null : value,
            status: status === "Excluded" ? "Confirmed" : status,
            intent:
              status === "Excluded"
                ? "excluded"
                : unresolved
                  ? "unknown"
                  : "required",
            question: unresolved ? question : null,
            reason:
              reason || (!unresolved ? "Reviewed against client wording." : ""),
            evidence: missing
              ? null
              : { sourceId: source.id, quote, occurrence: selected },
          });
          if (!result.success)
            return setError(
              "Fill the label and relevant fields, including a reason and question for gaps.",
            );
          const f = verify(result.data, source, !proposal);
          if (proposal && f.flags.length)
            return setError(
              "Please check the quote or propose this as unclear.",
            );
          if (
            !proposal &&
            (f.flags.some((x) => x.startsWith("Value")) ||
              (original && f.flags.length && value !== original.value))
          ) {
            note(value);
            return;
          }
          save({ ...f, id: proposal ? f.id : original?.id || f.id });
        }}
      >
        <label>
          Status
          <select value={status} onChange={(e) => setStatus(e.target.value)}>
            {[
              "Confirmed",
              "Excluded",
              "Unclear",
              ...(proposal ? [] : ["Missing", "Personal note"]),
            ].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        {!personal && (
          <div className="pair">
            <label>
              Field
              <input
                maxLength={100}
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
              />
            </label>
            <label>
              Category
              <select
                value={category}
                onChange={(e) =>
                  setCategory(e.target.value as Candidate["category"])
                }
              >
                {categories.map((x) => (
                  <option key={x}>{x}</option>
                ))}
              </select>
            </label>
          </div>
        )}
        {!personal && !missing && (
          <>
            <label>
              Find exact evidence in {source.kind}
              <textarea
                rows={2}
                maxLength={1000}
                value={quote}
                onChange={(e) => {
                  setQuote(e.target.value);
                  setOcc(null);
                  if (!value || value === quote)
                    setValue(
                      e.target.value.length <= 500 ? e.target.value : "",
                    );
                }}
              />
            </label>
            {options.length > 1 ? (
              <label>
                Choose occurrence
                <select
                  value={occ ?? ""}
                  onChange={(e) =>
                    setOcc(
                      e.target.value === "" ? null : Number(e.target.value),
                    )
                  }
                >
                  <option value="">Select location</option>
                  {options.map((m, i) => (
                    <option key={i} value={i}>
                      {m.start} ·{" "}
                      {source.text.slice(Math.max(0, m.start - 30), m.end + 30)}
                    </option>
                  ))}
                </select>
              </label>
            ) : (
              <small>
                {options.length
                  ? "Exact match"
                  : "Enter a phrase from the source"}
              </small>
            )}
          </>
        )}
        {!missing && (
          <label>
            {personal ? "Personal note" : "Value"}
            <input
              required
              maxLength={500}
              value={value}
              onChange={(e) => setValue(e.target.value)}
            />
          </label>
        )}
        {unresolved && (
          <>
            <label>
              Why it matters
              <input
                required
                maxLength={500}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <label>
              Follow-up question
              <input
                required
                maxLength={300}
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
              />
            </label>
          </>
        )}
        {!personal && !missing && (
          <label className="check">
            <input type="checkbox" required />I checked the meaning, owner and
            scope against the source.
          </label>
        )}
        <small>
          Unsupported edits stay separate from confirmed work. Personal notes
          are kept out of copies.
        </small>
        <div role="alert">{error}</div>
        <button className="primary">Save detail</button>
      </form>
    </Modal>
  );
}
