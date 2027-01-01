import { useState, type ReactNode } from "react";
import {
  Copy,
  FileText,
  HelpCircle,
  MessageSquareText,
  PenLine,
  ScanText,
} from "lucide-react";
import {
  groups,
  line,
  tasks,
  questions,
  type Base,
  type Span,
  type Finding,
  type Source,
} from "shared";
import { Badge, states, statusOf, Empty, type Status } from "./UI";
import { Editor } from "./Editor";
type Focus = (a: Span) => void;
export function Overview({
  rows,
  select,
  filter,
}: {
  rows: Finding[];
  select: (s: string) => void;
  filter: string;
}) {
  const keys = Object.keys(states) as Status[];
  const counts = keys.map(
    (key) => rows.filter((r) => statusOf(r) === key).length,
  );
  return (
    <section className="overview card" aria-label="Requirement summary">
      <div className="totals">
        <button onClick={() => select("All")} aria-pressed={filter === "All"}>
          <FileText />
          <span>All requirements</span>
          <b>{rows.length}</b>
        </button>
        {keys.map((key, i) => {
          const Icon = states[key];
          return (
            <button
              key={key}
              className={key}
              onClick={() => select(key)}
              aria-pressed={filter === key}
            >
              <Icon />
              <span>{key}</span>
              <b>{counts[i]}</b>
            </button>
          );
        })}
      </div>
      <div className="segments" aria-label="Status distribution" role="group">
        {keys.map(
          (key, i) =>
            counts[i] > 0 && (
              <button
                key={key}
                title={key + " · " + counts[i]}
                aria-label={"Filter " + key + " requirements"}
                className={key}
                style={{ flexGrow: counts[i] }}
                onClick={() => select(key)}
              />
            ),
        )}
      </div>
    </section>
  );
}
export function Passage({
  source,
  proof,
  rows,
  show,
}: {
  source: Source;
  proof: Span | null;
  rows: Finding[];
  show: Focus;
}) {
  // Clip overlapping highlights to a single text stream. The selected span always wins.
  const selected = proof?.sourceId === source.id ? proof : null;
  const spans = rows.flatMap((f) =>
    f.spans
      .filter(
        (a) =>
          a.sourceId === source.id &&
          (!selected || a.end <= selected.start || a.start >= selected.end),
      )
      .map((a) => ({ a, f })),
  );
  const parts: ReactNode[] = [];
  let cursor = 0;
  for (const { a, f } of [
    ...spans,
    ...(selected ? [{ a: selected, f: null }] : []),
  ].sort((a, b) => a.a.start - b.a.start)) {
    if (a.start < cursor) continue;
    parts.push(source.text.slice(cursor, a.start));
    parts.push(
      f ? (
        <span
          role="button"
          tabIndex={0}
          onKeyDown={(event) => {
            if (event.key === "Enter" || event.key === " ") {
              event.preventDefault();
              show(a);
            }
          }}
          key={a.start}
          className={statusOf(f)}
          title={f.label + " · " + statusOf(f)}
          aria-label={a.quote + " · " + statusOf(f) + " · " + f.label}
          onClick={() => {
            if (getSelection()?.isCollapsed !== false) show(a);
          }}
        >
          {source.text.slice(a.start, a.end)}
        </span>
      ) : (
        <mark key={a.start} tabIndex={-1}>
          {source.text.slice(a.start, a.end)}
        </mark>
      ),
    );
    cursor = a.end;
  }
  return (
    <div className="source">
      {parts}
      {source.text.slice(cursor)}
    </div>
  );
}
export function Evidence({
  finding: f,
  show,
}: {
  finding: Finding;
  show: Focus;
}) {
  return (
    <>
      {f.spans.map((a, i) => (
        <button key={i} className="ghost" onClick={() => show(a)}>
          <ScanText />
          Evidence {f.spans.length > 1 ? i + 1 : ""}
        </button>
      ))}
    </>
  );
}
type Common = {
  d: Base;
  edit: (f: Finding) => void;
  write: (s: string) => void;
  change: (p: Partial<Base>) => void;
  copyButton: (key: "brief" | "checklist" | "questions") => ReactNode;
};
export function Findings({
  rows,
  filter,
  show,
  controls,
  reset,
}: {
  rows: Finding[];
  filter: string;
  show: Focus;
  controls: (f: Finding) => ReactNode;
  reset: () => void;
}) {
  const matches = rows.filter(
    (f) => filter === "All" || statusOf(f) === filter,
  );
  return (
    <div className="stack">
      {filter !== "All" && (
        <div className="bar">
          <strong>
            {filter} · {matches.length}
          </strong>
          <button onClick={reset}>Show all</button>
        </div>
      )}
      {!matches.length && (
        <Empty
          title={
            rows.length ? "No matching requirements" : "No requirements yet"
          }
        >
          <p>
            {rows.length
              ? "Choose another status above."
              : "Use Add detail to link a requirement to the request or record a missing decision."}
          </p>
        </Empty>
      )}
      {matches.map((f) => (
        <article key={f.id} className="finding">
          <div className="bar">
            <small className="category">{f.category}</small>
            <Badge status={statusOf(f)} />
          </div>
          <h3>{f.label}</h3>
          <div>{f.value || "To be confirmed"}</div>
          {f.spans.map((a, i) => (
            <button
              key={i}
              className="excerpt"
              onClick={() => show(a)}
              title="Locate in client message"
            >
              “{a.quote}”
            </button>
          ))}
          <p>{f.reason}</p>
          {!!f.flags.length && (
            <p className="bad">Needs review · {f.flags.join(" ")}</p>
          )}
          {f.question && (
            <div className="ask">
              <HelpCircle />
              {f.question}
            </div>
          )}
          {controls(f)}
        </article>
      ))}
    </div>
  );
}
const headings: Record<string, string> = {
  Goal: "Goals and objectives",
  Scope: "Project scope and deliverables",
  Features: "Features",
  Constraints: "Technical requirements and constraints",
  Schedule: "Timeline",
  Responsibilities: "Client responsibilities",
  "Other details": "Project overview",
  "Unresolved decisions": "Open questions",
  Exclusions: "Exclusions",
};
export function Brief({
  d,
  write,
  change,
  copyButton,
  save,
  note,
  show,
  edit,
}: Common & {
  save: (f: Finding) => void;
  note: (s: string) => void;
  show: Focus;
}) {
  const [inline, choose] = useState("");
  const work = tasks(d),
    done = work.filter((f) => d.checked.includes(f.id)).length,
    sections = groups(d);
  return (
    <div className="stack">
      <div className="bar">
        <h2>Project overview</h2>
        {copyButton("brief")}
      </div>
      {!sections.length && (
        <Empty title="Your brief is empty">
          Add a finding to start building your brief.
        </Empty>
      )}
      {sections.map(([title, list]) => (
        <details open key={title} className="panel">
          <summary>
            {headings[title] || title} · {list.length}
          </summary>
          <button
            className="ghost sectionCopy"
            aria-label={"Copy section " + title}
            onClick={() => write([title, ...list.map(line)].join("\n"))}
          >
            <Copy />
            Copy section
          </button>
          {list.map((f) => (
            <div key={f.id} className="entry">
              <div>{line(f)}</div>
              {f.status !== "Confirmed" && <p>{f.question}</p>}
              {inline === f.id ? (
                <Editor
                  inline
                  original={f}
                  source={
                    d.sources.find((s) => s.id === f.evidence?.sourceId) ||
                    d.sources[0]
                  }
                  close={() => choose("")}
                  note={(s) => {
                    note(s);
                    choose("");
                  }}
                  save={(item) => {
                    save(item);
                    choose("");
                  }}
                />
              ) : (
                <div className="actions">
                  <button className="ghost" onClick={() => choose(f.id)}>
                    <PenLine />
                    Edit inline
                  </button>
                  <Evidence finding={f} show={show} />
                </div>
              )}
            </div>
          ))}
        </details>
      ))}
      <div className="bar">
        <h2>Confirmed work</h2>
        {copyButton("checklist")}
      </div>
      {work.length ? (
        <>
          <small>
            {done} of {work.length} complete
          </small>
          <progress
            aria-label="Checklist completion"
            value={done}
            max={work.length}
          />
          {(["deliverable", "feature"] as const).map((key) => {
            const group = work.filter((f) => f.category === key);
            return (
              group.length > 0 && (
                <details open key={key} className="panel">
                  <summary>
                    {key === "feature" ? "Features" : "Deliverables"} ·{" "}
                    {group.length}
                  </summary>
                  {group.map((f) => (
                    <div className="entry" key={f.id}>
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
                      <div className="actions">
                        <Evidence finding={f} show={show} />
                        <button className="ghost" onClick={() => edit(f)}>
                          Edit
                        </button>
                      </div>
                    </div>
                  ))}
                </details>
              )
            );
          })}
        </>
      ) : (
        <Empty title="No confirmed work yet">
          Confirm an actionable feature or deliverable with evidence to start
          the checklist.
        </Empty>
      )}
    </div>
  );
}
export function Questions({
  d,
  copyButton,
  edit,
  write,
  change,
  reply,
}: Common & { reply: (f: Finding) => void }) {
  const all = questions(d);
  const [filter, set] = useState("All");
  const visible = all
    .map((f, i) => ({ f, i }))
    .filter(({ f }) => filter === "All" || f.status === filter);
  return (
    <div className="stack">
      <div className="bar">
        <h2>Priority questions</h2>
        {copyButton("questions")}
      </div>
      <div className="actions">
        {["All", "Missing", "Unclear"].map((s) => (
          <button key={s} aria-pressed={filter === s} onClick={() => set(s)}>
            {s}
          </button>
        ))}
      </div>
      {!visible.length && (
        <Empty
          title={
            all.length ? "No questions in this filter" : "No open questions."
          }
        >
          {all.length
            ? "Choose All to view remaining questions."
            : "Any new unresolved findings will appear here."}
        </Empty>
      )}
      {visible.map(({ f, i }) => (
        <article key={f.id}>
          <div className="bar">
            <strong>
              Priority {i + 1} · {f.label}
            </strong>
            <Badge status={statusOf(f)} />
          </div>
          <label>
            Question {i + 1}
            <textarea
              rows={2}
              key={f.question}
              defaultValue={f.question || ""}
              maxLength={300}
              onBlur={(e) => {
                const question = e.target.value.trim();
                if (question && question !== f.question)
                  change({
                    findings: d.findings.map((x) =>
                      x === f ? { ...f, question } : x,
                    ),
                  });
                else e.target.value = f.question || "";
              }}
            />
          </label>
          <p>{f.reason}</p>
          <div className="actions">
            <button onClick={() => write(f.question!)}>
              <Copy />
              Copy question
            </button>
            <button onClick={() => edit(f)}>Review</button>
            <button onClick={() => reply(f)}>
              <MessageSquareText />
              Add answer
            </button>
          </div>
        </article>
      ))}
    </div>
  );
}
