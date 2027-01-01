import { useState, useReducer, useMemo, useRef, useEffect } from "react";

import {
  PenLine,
  Trash2,
  Plus,
  Copy,
  LockKeyhole,
  Undo2,
  Redo2,
  PanelLeft,
  Eye,
  MessageSquarePlus,
  Save,
} from "lucide-react";
import { Appearance, Brand, reveal } from "./UI";
import { Intake, example } from "./Intake";
import {
  Overview,
  Passage,
  Findings,
  Brief,
  Questions,
  Evidence,
} from "./Analysis";
import "./workspace.css";
import {
  active,
  assess,
  baseDraft,
  prove,
  type Language,
  copies,
  fresh,
  uid,
  type Base,
  type Finding,
  type Span,
} from "shared";
import { Modal, Editor } from "./Editor";

import { load, store, discard } from "./storage";
import { ReviewInsights, ExportMenu } from "./Insights";
import { Replies } from "./Replies";

// Yield between real work phases so rendering and cancellation can proceed.
const yieldToBrowser = () =>
  new Promise<void>((resolve) => setTimeout(resolve, 0));
export default function Workspace() {
  const [answer, setAnswer] = useState<Finding>();

  const [stage, setStage] = useState(""),
    [collapsed, collapse] = useState(false);
  const future = useRef<Base[]>([]);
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
  useEffect(() => {
    if (!message || !draft) return;
    const timeout = setTimeout(() => setMessage(""), 3000);
    return () => clearTimeout(timeout);
  }, [message, draft]);
  async function analyse() {
    if (job.current) return;
    if (!text.trim() || text.length > 10000)
      return setMessage("Enter 1–10,000 characters including some words.");
    const controller = new AbortController();
    job.current = controller;
    setBusy(true);
    setMessage("");
    setStage("Validating input…");
    await yieldToBrowser();
    if (job.current !== controller) return;
    const next = { ...fresh(text), language: locale };
    try {
      if (!baseDraft.safeParse(next).success)
        return setMessage(
          "Check the request and language before trying again.",
        );
      setStage("Analysing the request and checking evidence…");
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
      if (job.current !== controller) return;
      if (response.ok && next.revision !== result.revision) {
        setMessage("This result belongs to an earlier request. Please retry.");
        setFailed(true);
        return;
      }
      if (!response.ok) {
        setMessage(result.message);
        setFailed(true);
        return;
      }
      setStage("Verifying evidence…");
      await yieldToBrowser();
      if (job.current !== controller) return;
      const parsed = baseDraft.safeParse({
        ...next,
        findings: result.findings,
      });
      if (
        !parsed.success ||
        parsed.data.findings.some(
          (f) => !f.accepted || !prove(f, parsed.data.sources),
        )
      ) {
        setMessage(
          "Could not verify the returned evidence. Retry or review manually.",
        );
        setFailed(true);
        return;
      }
      setStage("Preparing the brief…");
      await yieldToBrowser();
      if (job.current !== controller) return;
      setDraft(parsed.data);
      setMessage("Analysis completed. Review the evidence before sharing.");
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
  const d = useMemo(() => draft || fresh(""), [draft]),
    src = d.sources[sourceIndex] || d.sources[0],
    rows = useMemo(() => active(d), [d]),
    copy = useMemo(() => copies(d), [d]),
    insights = useMemo(() => assess(d), [d]);
  function move(back: boolean) {
    const from = back ? history : future,
      to = back ? future : history;
    const previous = from.current.pop();
    if (!previous) return;
    to.current.push(d);
    const revision = d.revision + 1;
    const pending = previous.pending;
    setDraft({
      ...previous,
      revision,
      pending: pending && {
        ...pending,
        proposals: pending.proposals.map((p) =>
          p.baseRevision === previous.revision
            ? { ...p, baseRevision: revision }
            : p,
        ),
      },
    });
    setSourceIndex(0);
    setProof(null);
    setFilter("All");
    setMessage(back ? "Change undone." : "Change restored.");
  }
  function note(value: string) {
    change({
      notes: [...d.notes, { id: uid(), text: value, origin: "Added by user" }],
    });
    collapse(false);
    setMessage("Saved separately as Added by user.");
  }
  function change(p: Partial<Base>) {
    future.current = [];
    setProof(null);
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
    future.current = [];
    collapse(false);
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
    collapse(false);
    setSourceIndex(d.sources.findIndex((x) => x.id === a.sourceId));
    setProof({ ...a });
    setSheet(innerWidth <= 800);
  }
  useEffect(() => {
    if (proof)
      reveal(document.querySelector(sheet ? "dialog mark" : "aside mark"));
  }, [proof, sheet]);
  const passage = (
    <Passage rows={rows} source={src} proof={proof} show={show} />
  );
  const editRow = (row: Finding) => setEdit({ row });
  const common = { d, write, copyButton, edit: editRow, change };
  const controls = (f: Finding) => (
    <div className="actions">
      <Evidence finding={f} show={show} />
      <button className="ghost" onClick={() => editRow(f)}>
        <PenLine />
        {f.status === "Confirmed" ? "Edit" : "Review"}
      </button>
      <button
        onClick={() =>
          change({
            findings: d.findings.map((x) =>
              x === f ? { ...x, active: false } : x,
            ),
          })
        }
      >
        <Trash2 />
        Remove
      </button>
    </div>
  );
  return (
    <>
      <header>
        <div className="bar wrap">
          <Brand leave={leaveWorkspace} />
          <div className="actions">
            <Appearance />
            {draft ? (
              <div className="actions">
                <small>
                  <LockKeyhole />
                  {mode.mode === "fixture" ? "Synthetic demo · " : ""}
                  {saved === draft ? "Saved" : "Unsaved"}
                </small>
                <button onClick={saveLocal}>
                  <Save />
                  Save on this device
                </button>
                <button onClick={clear}>Clear</button>
              </div>
            ) : (
              <a className="homeLink" href="/" onClick={leaveWorkspace}>
                Back to home
              </a>
            )}
          </div>
        </div>
      </header>
      <div className={draft ? "toast" : "srOnly"} role="status">
        {message}
      </div>
      {(restore || broken) && (
        <section className="wrap restore card bar">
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
                  future.current = [];
                  collapse(false);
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
        <Intake
          text={text}
          replace={(value) => {
            setText(value);
            setFailed(false);
            setMessage("");
          }}
          locale={locale}
          choose={setLocale}
          mode={mode}
          start={start}
          busy={busy}
          analyse={analyse}
          cancel={cancel}
          message={message}
          notify={setMessage}
          failed={failed}
          stage={stage}
          hasDraft={!!restore || !!saved || broken}
        />
      ) : (
        <main className="wrap review">
          <div className="bar">
            <h1>Request review</h1>
            <div className="actions">
              <button
                className="primary"
                onClick={() => {
                  setAnswer(undefined);
                  setReplyOpen(true);
                }}
              >
                <MessageSquarePlus />
                {d.pending ? "Review pending reply" : "Add client reply"}
              </button>
              <button
                disabled={!history.current.length}
                onClick={() => move(true)}
              >
                <Undo2 />
                Undo
              </button>
              <button
                disabled={!future.current.length}
                onClick={() => move(false)}
              >
                <Redo2 />
                Redo
              </button>
              <button disabled={!copy.all} onClick={() => setPreview(copy.all)}>
                <Eye />
                Preview
              </button>
              {copyButton("all")}
              <ExportMenu draft={d} />
            </div>
          </div>
          <Overview
            rows={rows}
            filter={tab === "Findings" ? filter : ""}
            select={(value) => {
              setFilter(value);
              setTab("Findings");
              if (innerWidth <= 800)
                document
                  .getElementById("results")
                  ?.scrollIntoView({ block: "start" });
            }}
          />
          <div className="bar panelTools">
            <button
              className="collapse ghost"
              aria-expanded={!collapsed}
              onClick={() => collapse(!collapsed)}
            >
              <PanelLeft />
              {collapsed ? "Show source" : "Hide source"}
            </button>
            <button
              className="readiness"
              onClick={() => setTab("Readiness & risks")}
            >
              <strong>Brief readiness · {insights.score}/100</strong>
              <progress
                aria-label="Readiness"
                value={insights.score}
                max="100"
              />
              <span>
                {insights.risks.length}{" "}
                {insights.risks.length === 1 ? "risk" : "risks"} to review →
              </span>
            </button>
          </div>
          <div className={"layout" + (collapsed ? " collapsed" : "")}>
            <aside className="card">
              <h2>Client messages</h2>
              <nav className="sources" aria-label="Client messages">
                {d.sources.map((s, i) => (
                  <button
                    key={s.id}
                    aria-pressed={i === sourceIndex}
                    onClick={() => {
                      setSourceIndex(i);
                      setProof(null);
                    }}
                  >
                    {i ? "Reply " + i : "Original request"}
                  </button>
                ))}
              </nav>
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
            <section className="results" id="results">
              <nav className="views" aria-label="Review views">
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
              <div className="enter" key={tab}>
                {tab === "Readiness & risks" ? (
                  <ReviewInsights data={insights} show={show} />
                ) : tab === "Findings" ? (
                  <Findings
                    rows={rows}
                    filter={filter}
                    show={show}
                    controls={controls}
                    reset={() => setFilter("All")}
                  />
                ) : tab === "Brief & checklist" ? (
                  <Brief {...common} show={show} save={update} note={note} />
                ) : (
                  <Questions
                    {...common}
                    reply={(item) => {
                      setAnswer(d.pending ? undefined : item);
                      setReplyOpen(true);
                    }}
                  />
                )}
              </div>
            </section>
          </div>
        </main>
      )}
      {replyOpen && (
        <Replies
          answer={answer}
          d={d}
          mode={mode}
          close={() => setReplyOpen(false)}
          persist={(pending) => {
            future.current = [];
            setDraft({ ...d, pending });
          }}
          commit={(next, summary) => {
            if (next.revision !== d.revision)
              history.current = [
                ...history.current.slice(-19),
                { ...d, pending: undefined },
              ];
            setDraft(next);
            setProof(null);
            future.current = [];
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
          note={note}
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
