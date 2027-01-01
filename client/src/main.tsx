import { useState, useReducer, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  FileCheck2,
  ScanText,
  ShieldCheck,
  ArrowRight,
  FileText,
  Plus,
  CheckCircle2,
  HelpCircle,
  CircleDashed,
  Ban,
  Copy,
  LockKeyhole,
  Undo2,
} from "lucide-react";
import {
  active,
  assess,
  language,
  type Language,
  copies,
  groups,
  line,
  questions,
  tasks,
  fresh,
  uid,
  type Base,
  type Finding,
  type Span,
} from "shared";
import { Modal, Editor } from "./Editor";
import "./style.css";
import { LandingPage } from "./Landing";
import { load, store, discard } from "./storage";
import { ReviewInsights, ExportMenu } from "./Insights";
import { Replies } from "./Replies";
const example = "Build a modern website quickly.";
function Workspace() {
  const [locale, setLocale] = useState<Language>("Auto");
  const [text, setText] = useState(() =>
      new URLSearchParams(window.location.search).get("example") === "1"
        ? example
        : "",
    ),
    [draft, setDraft] = useReducer(
      (_: Base | null, next: Base | null) => next,
      null,
    ),
    [tab, setTab] = useState("Findings"),
    [filter, setFilter] = useState("All"),
    [message, setMessage] = useState(""),
    [edit, setEdit] = useState<{ row?: Finding; selection?: string } | null>(
      null,
    ),
    [proof, setProof] = useState<Span | null>(null),
    [preview, setPreview] = useState(""),
    [sheet, setSheet] = useState(false),
    [sourceIndex, setSourceIndex] = useState(0);
  const [saved, setSaved] = useState<Base | null>(null),
    [restore, setRestore] = useState<Base | null>(null),
    [broken, setBroken] = useState(false);
  useEffect(() => {
    try {
      setRestore(load());
    } catch {
      setBroken(true);
    }
  }, []);
  function erase() {
    try {
      discard();
      setSaved(null);
      setRestore(null);
      setBroken(false);
      return true;
    } catch {
      setMessage("Device storage blocked. Could not verify deletion.");
      return false;
    }
  }
  function saveLocal() {
    if (
      !confirm(
        "Save one copy on this device? Anyone sharing this browser can read it. This replaces any previous copy.",
      )
    )
      return;
    try {
      store(d);
      setSaved(d);
      setRestore(null);
      setBroken(false);
      setMessage("Saved on this device.");
    } catch {
      setMessage("Storage unavailable or full. Your edits remain in this tab.");
    }
  }
  const [replyOpen, setReplyOpen] = useState(false);
  const [mode, setMode] = useState({ mode: "manual", available: false }),
    [busy, setBusy] = useState(false),
    [failed, setFailed] = useState(false);
  const job = useRef<AbortController | null>(null),
    base = import.meta.env.VITE_API_BASE_URL || "";
  useEffect(() => {
    fetch(base + "/api/health")
      .then((r) => r.json())
      .then(setMode)
      .catch(() =>
        setMessage("Server unavailable. Manual review still works."),
      );
  }, [base]);
  function cancel() {
    job.current?.abort();
    job.current = null;
    setBusy(false);
  }
  async function analyse() {
    if (job.current) return;
    if (!text.trim() || text.length > 10000)
      return setMessage("Enter 1–10,000 characters including some words.");
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setMessage("");
    const next = { ...fresh(text), language: locale };
    try {
      const response = await fetch(base + "/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          language: locale,
          revision: next.revision,
          request: { id: next.sources[0].id, text },
        }),
        signal: controller.signal,
      });
      const result = await response.json();
      if (
        job.current !== controller ||
        (next.revision !== result.revision && response.ok)
      )
        return;
      if (!response.ok) {
        setMessage(result.message);
        setFailed(true);
        return;
      }
      setDraft({ ...next, findings: result.findings });
      setFailed(false);
    } catch {
      if (!controller.signal.aborted) {
        setMessage("Connection interrupted. Retry or review manually.");
        setFailed(true);
      }
    } finally {
      if (job.current === controller) cancel();
    }
  }
  const history = useRef<Base[]>([]),
    viewer = useRef<HTMLDivElement>(null);
  const d = draft || fresh(text),
    src = d.sources[sourceIndex] || d.sources[0],
    rows = active(d),
    copy = copies(d),
    insights = assess(d);
  function change(p: Partial<Base>) {
    history.current = [...history.current.slice(-19), d];
    setDraft({ ...d, ...p, revision: d.revision + 1 });
    setMessage("");
    setEdit(null);
  }
  function start() {
    cancel();
    if (!text.trim() || text.length > 10000)
      return setMessage(
        "Enter between 1 and 10,000 characters, including some words.",
      );
    setDraft({ ...fresh(text), language: locale });
    setMessage("");
  }
  function leaveWorkspace(event: React.MouseEvent<HTMLAnchorElement>) {
    if (
      !event.ctrlKey &&
      !event.metaKey &&
      !event.shiftKey &&
      (draft ? saved !== draft : !!text) &&
      !confirm("Return home and leave unsaved changes behind?")
    )
      event.preventDefault();
  }
  function loadExample() {
    if (!text || text === example || confirm("Replace the current request?")) {
      setText(example);
      setMessage("");
      document.getElementById("request")?.focus();
    }
  }
  const reviewing = !!draft;
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [reviewing]);
  function clear() {
    if (!confirm("Clear this request, edits and saved device copy?")) return;
    cancel();
    setMessage("");
    erase();
    setReplyOpen(false);
    setSheet(false);
    setFailed(false);
    history.current = [];
    setText("");
    setDraft(null);
    setTab("Findings");
    setProof(null);
    setSourceIndex(0);
    setFilter("All");
    setPreview("");
    setEdit(null);
  }
  function update(f: Finding) {
    const old = d.findings.find((x) => x.id === f.id);
    if (old?.intent === "conflicting" && f.status === "Confirmed") {
      setEdit(null);
      return setMessage(
        "Resolve the conflicting statements through a client reply.",
      );
    }
    change({
      checked:
        old?.value !== f.value
          ? d.checked.filter((id) => id !== f.id)
          : d.checked,
      findings: [...d.findings.filter((x) => x.id !== f.id), f],
    });
    setFilter("All");
  }
  async function write(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setMessage("Copied to clipboard.");
      setPreview("");
    } catch {
      setPreview(value);
      setMessage("Clipboard unavailable. Select the text to copy manually.");
    }
  }
  const copyButton = (key: keyof typeof copy) => (
    <button disabled={!copy[key]} onClick={() => write(copy[key])}>
      <Copy />
      Copy {key}
    </button>
  );
  function show(a: Span) {
    setSourceIndex(d.sources.findIndex((x) => x.id === a.sourceId));
    setProof({ ...a });
    setSheet(innerWidth <= 800);
  }
  useEffect(() => {
    if (proof)
      document
        .querySelector(sheet ? "dialog mark" : "aside mark")
        ?.scrollIntoView({ block: "center" });
  }, [proof, sheet]);
  const passage = (
    <div className="source">
      {proof && src.id === proof.sourceId ? (
        <>
          {src.text.slice(0, proof.start)}
          <mark>{src.text.slice(proof.start, proof.end)}</mark>
          {src.text.slice(proof.end)}
        </>
      ) : (
        src.text
      )}
    </div>
  );
  const controls = (f: Finding) => (
    <div className="actions">
      {f.spans.map((a, i) => (
        <button key={i} onClick={() => show(a)}>
          <ScanText />
          Evidence {f.spans.length > 1 ? i + 1 : ""}
        </button>
      ))}
      <button onClick={() => setEdit({ row: f })}>Edit</button>
      <button
        onClick={() =>
          change({
            findings: d.findings.map((x) =>
              x === f ? { ...x, active: false } : x,
            ),
          })
        }
      >
        Remove
      </button>
    </div>
  );
  return (
    <>
      <header>
        <div className="bar wrap">
          <a
            className="brand"
            href="/"
            aria-label="BriefReady home"
            onClick={leaveWorkspace}
          >
            <i>
              <FileCheck2 />
            </i>
            BriefReady
          </a>
          {draft ? (
            <div className="actions">
              <small>
                <LockKeyhole />
                {mode.mode === "fixture" ? "Synthetic demo · " : ""}
                {saved === draft ? "Saved" : "Unsaved"}
              </small>
              <button onClick={saveLocal}>Save on this device</button>
              <button onClick={clear}>Clear</button>
            </div>
          ) : (
            <a className="homeLink" href="/" onClick={leaveWorkspace}>
              Back to home
            </a>
          )}
        </div>
      </header>
      <div role="status">{message}</div>
      {(restore || broken) && (
        <section className="wrap card bar">
          <strong>
            {broken
              ? "Device storage is blocked or the draft is invalid."
              : "A saved draft is available on this device."}
          </strong>
          <div className="actions">
            {restore && (
              <button
                onClick={() => {
                  if (
                    (draft || text) &&
                    !confirm("Replace current work with saved draft?")
                  )
                    return;
                  cancel();
                  history.current = [];
                  setDraft(restore);
                  setSaved(restore);
                  setRestore(null);
                  setSourceIndex(0);
                  setProof(null);
                  setMessage("");
                }}
              >
                Resume
              </button>
            )}
            <button
              onClick={() => {
                if (confirm("Delete the device copy?")) erase();
              }}
            >
              Discard
            </button>
            <button
              onClick={() => {
                setRestore(null);
                setBroken(false);
              }}
            >
              Dismiss
            </button>
          </div>
        </section>
      )}
      {!draft ? (
        <main>
          <section className="intake" id="workspace">
            <div className="bar" style={{ marginBottom: 16 }}>
              <h1>Review a client request</h1>
              <div className="actions">
                <small>
                  <LockKeyhole />
                  Tab only
                </small>
                {(text || busy) && <button onClick={clear}>Clear</button>}
              </div>
            </div>
            <section className="card">
              <div className="bar">
                <label htmlFor="request">Client request</label>
                <button className="link" disabled={busy} onClick={loadExample}>
                  <FileText />
                  Load example
                </button>
              </div>
              <div className="box">
                <textarea
                  id="request"
                  readOnly={busy}
                  placeholder="Paste a message in English, Hindi, Marathi or Hinglish…"
                  value={text}
                  onChange={(e) => {
                    setText(e.target.value);
                    setMessage("");
                  }}
                />
                <div className="bar">
                  <label className="language">
                    Review language
                    <select
                      value={locale}
                      disabled={busy}
                      onChange={(e) =>
                        setLocale(language.parse(e.target.value))
                      }
                    >
                      {language.options.map((l) => (
                        <option key={l}>{l}</option>
                      ))}
                    </select>
                  </label>
                  <small className={text.length > 10000 ? "bad" : ""}>
                    {text.length.toLocaleString("en-US")} / 10,000
                  </small>
                </div>
              </div>
              {text.length > 10000 && (
                <p className="bad">Shorten the request to 10,000 characters.</p>
              )}
              <p className="privacy">
                <ShieldCheck />
                Remove names, passwords and sensitive details before pasting.
              </p>
              <div className="foot">
                <small>
                  {mode.mode === "fixture"
                    ? "Synthetic demo · Known examples only."
                    : mode.available
                      ? "Analyse sends the request to Google Gemini. Use manual review for confidential content."
                      : mode.mode === "live"
                        ? "Set the Gemini API key on the server or review manually."
                        : "Manual mode · AI is off. Your request stays in this tab."}
                </small>
                <div className="actions">
                  <button onClick={start}>Review manually</button>
                  {busy ? (
                    <button onClick={cancel}>Analysing… Cancel</button>
                  ) : (
                    <button
                      className="primary"
                      disabled={!mode.available}
                      onClick={analyse}
                    >
                      {failed ? "Retry analysis" : "Analyse request"}{" "}
                      <ArrowRight />
                    </button>
                  )}
                </div>
              </div>
            </section>
          </section>
        </main>
      ) : (
        <main className="wrap review">
          <div className="bar">
            <h1>Request review</h1>
            <div className="actions">
              <button className="primary" onClick={() => setReplyOpen(true)}>
                {d.pending ? "Review pending reply" : "Add client reply"}
              </button>
              <button
                disabled={!history.current.length}
                onClick={() => {
                  const last = history.current.pop()!;
                  setDraft({ ...last, revision: d.revision + 1 });
                  setProof(null);
                  setSourceIndex(0);
                }}
              >
                <Undo2 />
                Undo
              </button>
              <button disabled={!copy.all} onClick={() => setPreview(copy.all)}>
                Preview
              </button>
              {copyButton("all")}
              <ExportMenu draft={d} />
            </div>
          </div>
          <button
            className="readiness"
            onClick={() => setTab("Readiness & risks")}
          >
            <strong>Brief readiness · {insights.score}/100</strong>
            <progress aria-label="Readiness" value={insights.score} max="100" />
            <span>{insights.risks.length} risks to review →</span>
          </button>
          <div className="layout">
            <aside className="card">
              <h2>Client messages</h2>
              <select
                aria-label="Source"
                value={sourceIndex}
                onChange={(e) => {
                  setSourceIndex(+e.target.value);
                  setProof(null);
                }}
              >
                {d.sources.map((s, i) => (
                  <option key={s.id} value={i}>
                    {i ? "Reply " + i : "Original request"}
                  </option>
                ))}
              </select>
              <div ref={viewer}>{passage}</div>
              <button
                className="primary"
                onClick={() => {
                  const s = getSelection();
                  setEdit({
                    selection:
                      s && viewer.current?.contains(s.anchorNode)
                        ? s.toString()
                        : "",
                  });
                }}
              >
                <Plus />
                Add detail
              </button>
              <p>
                <small>
                  Select source text first or search for an exact phrase in the
                  editor.
                </small>
              </p>
              {d.notes.map((n) => (
                <p key={n.id}>
                  <strong>{n.origin}</strong> · {n.text}{" "}
                  <button
                    onClick={() =>
                      change({ notes: d.notes.filter((x) => x !== n) })
                    }
                  >
                    Remove
                  </button>
                </p>
              ))}
            </aside>
            <section className="card">
              <nav>
                {[
                  "Findings",
                  "Brief & checklist",
                  "Questions",
                  "Readiness & risks",
                ].map((t) => (
                  <button
                    aria-pressed={tab === t}
                    key={t}
                    onClick={() => setTab(t)}
                  >
                    {t}
                  </button>
                ))}
              </nav>
              {tab === "Readiness & risks" ? (
                <ReviewInsights data={insights} show={show} />
              ) : tab === "Findings" ? (
                <>
                  <div className="actions">
                    {["All", "Confirmed", "Unclear", "Missing", "Excluded"].map(
                      (t) => (
                        <button
                          key={t}
                          aria-pressed={filter === t}
                          onClick={() => setFilter(t)}
                        >
                          {t}{" "}
                          {
                            rows.filter(
                              (f) =>
                                t === "All" ||
                                f.status === t ||
                                (t === "Excluded" && f.intent === "excluded"),
                            ).length
                          }
                        </button>
                      ),
                    )}
                  </div>
                  {!rows.length && (
                    <p>
                      Add a detail from the request, or record a missing
                      decision and its follow-up question.
                    </p>
                  )}
                  {rows
                    .filter(
                      (f) =>
                        filter === "All" ||
                        f.status === filter ||
                        (filter === "Excluded" && f.intent === "excluded"),
                    )
                    .map((f) => (
                      <article key={f.id}>
                        <div className="bar">
                          <strong>{f.label}</strong>
                          <small className={f.status}>
                            {f.intent === "excluded" ? (
                              <Ban />
                            ) : f.status === "Confirmed" ? (
                              <CheckCircle2 />
                            ) : f.status === "Missing" ? (
                              <CircleDashed />
                            ) : (
                              <HelpCircle />
                            )}
                            {f.status}
                            {f.intent === "excluded" ? " · Excluded" : ""}
                          </small>
                        </div>
                        <p>{f.value || "To be confirmed"}</p>
                        <small>{f.reason}</small>
                        {f.flags.length > 0 && (
                          <p className="bad">
                            Needs review · {f.flags.join(" ")}
                          </p>
                        )}
                        <p>{f.question}</p>
                        {f.flags.some((flag) =>
                          flag.startsWith("Repeated"),
                        ) && (
                          <small>
                            Edit this finding to choose its exact location.
                          </small>
                        )}
                        {controls(f)}
                      </article>
                    ))}
                </>
              ) : tab === "Brief & checklist" ? (
                <>
                  {copyButton("brief")}
                  {groups(d).map(([title, items]) => (
                    <article key={title}>
                      <h2>{title}</h2>
                      {items.map((f) => (
                        <div key={f.id}>
                          <p>{line(f)}</p>
                          {controls(f)}
                        </div>
                      ))}
                    </article>
                  ))}
                  <article>
                    <div className="bar">
                      <h2>Confirmed work</h2>
                      {copyButton("checklist")}
                    </div>
                    {!tasks(d).length && (
                      <p>
                        Confirm a builder deliverable or feature with evidence
                        to start your checklist.
                      </p>
                    )}
                    {tasks(d).map((f) => (
                      <div key={f.id}>
                        <label className="check">
                          <input
                            type="checkbox"
                            checked={d.checked.includes(f.id)}
                            onChange={(e) =>
                              change({
                                checked: e.target.checked
                                  ? [...d.checked, f.id]
                                  : d.checked.filter((id) => id !== f.id),
                              })
                            }
                          />
                          {f.value}
                        </label>
                        {controls(f)}
                      </div>
                    ))}
                  </article>
                </>
              ) : (
                <>
                  {copyButton("questions")}
                  {!questions(d).length && <p>No open questions.</p>}
                  {questions(d).map((f, i) => (
                    <article key={f.id}>
                      <label>
                        Question {i + 1}
                        <textarea
                          key={f.question}
                          defaultValue={f.question || ""}
                          maxLength={300}
                          onBlur={(e) => {
                            if (
                              e.target.value.trim() &&
                              e.target.value !== f.question
                            )
                              change({
                                findings: d.findings.map((x) =>
                                  x === f
                                    ? { ...f, question: e.target.value }
                                    : x,
                                ),
                              });
                            else e.target.value = f.question || "";
                          }}
                        />
                      </label>
                      <p>{f.reason}</p>
                      <button
                        disabled={!f.question?.trim()}
                        onClick={() => write(f.question!)}
                      >
                        Copy question
                      </button>
                    </article>
                  ))}
                </>
              )}
            </section>
          </div>
        </main>
      )}
      {replyOpen && (
        <Replies
          d={d}
          mode={mode}
          close={() => setReplyOpen(false)}
          persist={(pending) => setDraft({ ...d, pending })}
          commit={(next, summary) => {
            if (next.revision !== d.revision)
              history.current.push({ ...d, pending: undefined });
            setDraft(next);
            setReplyOpen(false);
            setMessage(summary);
            setFilter("All");
          }}
        />
      )}
      {edit && (
        <Editor
          source={
            d.sources.find((s) => s.id === edit.row?.evidence?.sourceId) || src
          }
          original={edit.row}
          initial={edit.selection}
          close={() => setEdit(null)}
          save={update}
          note={(value) => {
            change({
              notes: [
                ...d.notes,
                { id: uid(), text: value, origin: "Added by user" },
              ],
            });
            setMessage("Saved separately as Added by user.");
          }}
        />
      )}
      {sheet && (
        <Modal title="Client evidence" close={() => setSheet(false)}>
          {passage}
          <button onClick={() => setSheet(false)}>Return to finding</button>
        </Modal>
      )}
      {preview && (
        <Modal title="Plain text preview" close={() => setPreview("")}>
          <textarea
            readOnly
            rows={14}
            aria-label="Plain text"
            value={preview}
            onFocus={(e) => e.target.select()}
          />
          <button onClick={() => write(preview)}>Copy text</button>
        </Modal>
      )}
    </>
  );
}
const workspace = /^\/workspace\/?$/.test(window.location.pathname);
if (workspace) document.title = "Workspace · BriefReady";
createRoot(document.getElementById("root")!).render(
  workspace ? <Workspace /> : <LandingPage />,
);
