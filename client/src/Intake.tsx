import { useState } from "react";
import { language, type Language } from "shared";
import {
  ShieldCheck,
  FileText,
  ClipboardPaste,
  Globe,
  Smartphone,
  ShoppingBag,
  PenTool,
  Code2,
  Sparkles,
  Languages,
  LockKeyhole,
  ArrowRight,
} from "lucide-react";
const examples = [
  [Globe, "Website", "Build a modern website quickly."],
  [
    Smartphone,
    "Mobile app",
    "Create a habit tracker for Android and iOS. Users can log daily habits and see a weekly summary. Reminders might come later. I will send the icons.",
  ],
  [
    ShoppingBag,
    "E-commerce",
    "Build an online shop for handmade candles with product filters, a cart and card payments. No international shipping. I’ll send the photos. We need it before the holidays.",
  ],
  [
    PenTool,
    "UI/UX design",
    "Design the onboarding and dashboard screens for our finance app in Figma. Include a clickable prototype for mobile. No development. We want it to feel simple.",
  ],
  [
    Code2,
    "Software",
    "Develop a desktop inventory tool with CSV imports, stock alerts and a monthly report. We may need barcode scanning. I’ll provide sample data next week.",
  ],
] as const;
export const example = examples[0][2];
type Props = {
  text: string;
  replace: (s: string) => void;
  locale: Language;
  choose: (l: Language) => void;
  mode: { available: boolean; mode: string };
  busy: boolean;
  stage: string;
  failed: boolean;
  message: string;
  notify: (v: string) => void;
  start: () => void;
  analyse: () => void;
  cancel: () => void;
  hasDraft: boolean;
};
export function Intake({
  text,
  replace,
  locale,
  choose,
  mode,
  busy,
  stage,
  failed,
  message,
  notify,
  start,
  analyse,
  cancel,
  hasDraft,
}: Props) {
  const [project, setProject] = useState(0);
  function fill(value: string) {
    if (!text || text === value || confirm("Replace the current request?")) {
      replace(value);
      document.getElementById("request")?.focus();
    }
  }
  async function paste() {
    try {
      const value = await navigator.clipboard.readText();
      if (!value.trim())
        return notify("Your clipboard has no text. Copy a message first.");
      if (
        document.querySelector<HTMLTextAreaElement>("#request")?.value === text
      )
        fill(value);
    } catch {
      document.getElementById("request")?.focus();
      notify("Clipboard unavailable. Paste directly with Ctrl or ⌘ + V.");
    }
  }
  const invalid = text.length > 10000;
  return (
    <main className="intake wrap">
      <div className="kicker">New brief</div>
      <div className="bar">
        <h1>Review a client request</h1>
        <small>
          <LockKeyhole />
          {hasDraft ? "Working in this tab" : "No saved draft"}
        </small>
      </div>
      <p>
        Paste the original message to identify deliverables, decisions and open
        questions.
      </p>
      <section className="card composer">
        <div className="bar">
          <label htmlFor="request" className="titleIcon">
            <FileText />
            Client request
          </label>
          <div className="actions">
            <button disabled={busy} className="ghost" onClick={paste}>
              <ClipboardPaste />
              Paste
            </button>
            {!!text && (
              <button
                className="ghost"
                onClick={() => {
                  cancel();
                  replace("");
                  document.getElementById("request")?.focus();
                }}
              >
                Clear
              </button>
            )}
          </div>
        </div>
        <div className="box">
          <textarea
            id="request"
            placeholder="Paste a client message, email or meeting notes here…"
            readOnly={busy}
            value={text}
            aria-describedby="limit privacy"
            aria-invalid={invalid}
            onChange={(e) => replace(e.target.value)}
            onKeyDown={(e) => {
              if (
                (e.ctrlKey || e.metaKey) &&
                e.key === "Enter" &&
                !busy &&
                mode.available
              ) {
                e.preventDefault();
                analyse();
              }
            }}
          />
          <div className="bar">
            <label className="language">
              <Languages />
              Review language
              <select
                value={locale}
                disabled={busy}
                onChange={(e) => choose(language.parse(e.target.value))}
              >
                {language.options.map((l) => (
                  <option key={l}>{l}</option>
                ))}
              </select>
            </label>
            <small id="limit" className={invalid ? "bad" : ""}>
              {text.length.toLocaleString("en-US")} / 10,000
            </small>
          </div>
        </div>
        {invalid && (
          <p className="bad">
            Remove {text.length - 10000} characters to continue.
          </p>
        )}
        <div className="engine" id="privacy">
          <ShieldCheck />
          <div>
            <strong>Remove sensitive details before pasting.</strong>
            <p>
              {mode.mode === "fixture"
                ? "Synthetic demo · Known examples only."
                : mode.available
                  ? "Analyse sends the request to Google Gemini. Use manual review for confidential content."
                  : mode.mode === "live"
                    ? "Set the Gemini API key on the server or review manually."
                    : "Manual mode · AI is off. Your request stays in this tab."}
            </p>
          </div>
        </div>
        {message && <p className="notice">{message}</p>}
        {busy && (
          <div aria-live="polite" className="skeleton">
            {stage}
          </div>
        )}
        <div className="bar submitRow">
          <small>
            {mode.available && (
              <>
                Shortcut <kbd>Ctrl / ⌘ + Enter</kbd>
              </>
            )}
          </small>
          <div className="actions">
            <button onClick={start}>Review manually</button>
            {busy ? (
              <button onClick={cancel}>Analysing… Cancel</button>
            ) : (
              <button
                className="primary"
                disabled={!mode.available || invalid}
                onClick={analyse}
              >
                <Sparkles />
                {failed ? "Retry analysis" : "Analyse request"}
                <ArrowRight />
              </button>
            )}
          </div>
        </div>
      </section>
      <section className="samplePicker">
        <div className="bar">
          <h2>Sample requests</h2>
          <button onClick={() => fill(examples[project][2])} disabled={busy}>
            <FileText />
            Load example
          </button>
        </div>
        <div className="types" role="group" aria-label="Sample project type">
          {examples.map(([Icon, title], i) => (
            <button
              disabled={busy}
              key={title}
              aria-pressed={project === i}
              onClick={() => {
                setProject(i);
                fill(examples[i][2]);
              }}
            >
              <Icon />
              {title}
            </button>
          ))}
        </div>
      </section>
    </main>
  );
}
