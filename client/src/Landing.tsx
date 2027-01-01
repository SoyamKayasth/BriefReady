import { useState } from "react";
import {
  ArrowRight,
  Play,
  FileText,
  ShieldCheck,
  ScanText,
  GitCompare,
  MessageSquareText,
  Sparkles,
  Check,
  ListChecks,
  ClipboardPaste,
  FileDown,
  Menu,
  X,
  LockKeyhole,
  ArrowUpRight,
} from "lucide-react";
import { Appearance, Brand, Badge, type Status } from "./UI";
import "./landing.css";

const facts: {
  status: Status;
  label: string;
  value: string;
  question?: string;
}[] = [
  {
    label: "Website scope",
    status: "Confirmed",
    value: "A three-page bakery website",
  },
  {
    label: "Launch date",
    status: "Unclear",
    value: "As soon as possible",
    question: "What date do you need the website to go live?",
  },
  {
    label: "Content ownership",
    status: "Missing",
    value: "To be confirmed",
    question: "Who will supply the photos and copy?",
  },
  {
    label: "Online ordering",
    status: "Excluded",
    value: "Outside the launch scope",
  },
];
function Demo() {
  const [tab, set] = useState("Findings"),
    [focus, select] = useState(0);
  const link = (index: number, text: string) => (
    <button
      aria-pressed={focus === index}
      className={facts[index].status}
      onClick={() => {
        set("Findings");
        select(index);
      }}
    >
      {text}
    </button>
  );
  return (
    <section className="demo card" aria-label="Interactive example">
      <div className="demoTop bar">
        <strong>
          <i>
            <FileText />
          </i>
          Bakery website
        </strong>
        <small>Interactive example</small>
      </div>
      <div className="demoGrid">
        <div className="sampleSource">
          <h2>
            <MessageSquareText /> Client message
          </h2>
          <p>
            Hi! We need {link(0, "a three-page website")} for our bakery. We’d
            like to launch {link(1, "as soon as possible")}. Just a simple site,{" "}
            {link(3, "no online ordering")} for now.
          </p>
          <small>
            <ScanText /> Select a highlight to explore the evidence.
          </small>
        </div>
        <div className="sampleResult">
          <nav aria-label="Example views">
            {["Findings", "Questions", "Brief"].map((t) => (
              <button key={t} aria-pressed={tab === t} onClick={() => set(t)}>
                {t}
              </button>
            ))}
          </nav>
          <div key={tab} className="enter">
            {facts.map(({ status, label, value, question }, i) =>
              tab === "Findings" ? (
                <button
                  key={label}
                  className="demoRow"
                  aria-pressed={focus === i}
                  onClick={() => select(i)}
                >
                  <strong>{label}</strong>
                  <Badge status={status} />
                </button>
              ) : tab === "Questions" ? (
                question && <p key={label}>{question}</p>
              ) : (
                <p key={label}>
                  <b>{label}</b> · {i === 1 ? "To be confirmed" : value}
                </p>
              ),
            )}
            {tab === "Findings" && (
              <small aria-live="polite">
                {facts[focus].question || facts[focus].value}
              </small>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
const steps = [
  [
    ClipboardPaste,
    "Paste the request",
    "Start with an email, a chat or your notes from a client call.",
  ],
  [
    ScanText,
    "Check the details",
    "Check the original wording and ask about unresolved decisions.",
  ],
  [
    FileDown,
    "Share your brief",
    "Copy the agreed scope and checklist or download PDF and Word files.",
  ],
] as const;
const tools = [
  [
    ShieldCheck,
    "Evidence you can trace",
    "Jump from a finding to the exact words that support it. Keep your own assumptions separate.",
  ],
  [
    ListChecks,
    "Questions in priority order",
    "See up to five questions that matter most for scope, timing and responsibilities.",
  ],
  [
    GitCompare,
    "Changes you control",
    "Compare client replies side by side and decide which changes enter the brief.",
  ],
] as const;
export function LandingPage() {
  const [open, toggle] = useState(false);
  return (
    <div className="home">
      <header id="top">
        <div className="wrap bar">
          <Brand />
          <nav
            aria-label="Page sections"
            id="sections"
            className={open ? "visible" : ""}
            onClick={() => toggle(false)}
          >
            <a href="#how">How it works</a>
            <a href="#features">Features</a>
            <a href="#privacy">Privacy</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="actions">
            <Appearance />
            <a className="btn primary launch" href="/workspace">
              Open workspace <ArrowUpRight />
            </a>
            <button
              className="menu"
              aria-label="Menu"
              aria-expanded={open}
              aria-controls="sections"
              onClick={() => toggle(!open)}
            >
              {open ? <X /> : <Menu />}
            </button>
          </div>
        </div>
      </header>
      <main>
        <div className="hero">
          <svg
            className="waves"
            viewBox="0 0 1440 600"
            preserveAspectRatio="none"
            aria-hidden="true"
          >
            {Array.from({ length: 18 }, (_, i) => (
              <path
                key={i}
                d={
                  "M-20 " +
                  (155 + i * 13) +
                  " Q230 " +
                  (180 + i * 19) +
                  " 390 520 T890 540 Q1100 " +
                  (530 - i * 14) +
                  " 1460 " +
                  (130 + i * 12)
                }
              />
            ))}
          </svg>
          <div className="pitch wrap">
            <div className="pill">
              <Sparkles /> AI-assisted requirement analysis
            </div>
            <h1>
              Turn client messages into
              <br /> <em>clear project briefs.</em>
            </h1>
            <p>
              See what’s confirmed, spot gaps in scope and ask the right
              questions before you quote.
            </p>
            <div className="actions">
              <a href="/workspace" className="btn primary">
                Analyse a Requirement <ArrowRight />
              </a>
              <a href="/workspace?example=1" className="btn">
                <Play /> Try an Example
              </a>
            </div>
            <small>
              <Check /> No account needed <span>·</span>
              <LockKeyhole /> Manual review available
            </small>
          </div>
          <Demo />
        </div>
        {[steps, tools].map((list, i) => (
          <section className="band" key={i} id={i ? "features" : "how"}>
            <div className="wrap">
              <div className="kicker">{i ? "Features" : "How it works"}</div>
              <h2>
                {i ? "Stay in control of scope" : "From request to handoff"}
              </h2>
              <div className="trio">
                {list.map(([Icon, title, body], n) => (
                  <div key={title}>
                    <i>
                      <Icon />
                    </i>
                    {!i && <small>Step 0{n + 1}</small>}
                    <h3>{title}</h3>
                    <p>{body}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>
        ))}
        <section id="privacy" className="wrap privacyBox">
          <ShieldCheck />
          <div>
            <h2>Choose how to review your work</h2>
            <p>
              Manual review runs in this browser. Live analysis sends the
              request to Google Gemini. There’s no local AI model running on
              your device. Remove sensitive details before using AI.
            </p>
          </div>
        </section>
        <section id="faq" className="faq">
          <h2>Frequently asked questions</h2>
          {[
            [
              "Where is my work saved?",
              "Work stays in the tab until you choose to save a draft on this device. Other users of the browser profile can read a saved draft.",
            ],
            [
              "What languages are supported?",
              "English, Hindi, Marathi and Hinglish. Evidence stays in the client’s original words.",
            ],
            [
              "Is anything sent to my client?",
              "You decide what to share. Private notes and risk guidance stay out of copies and downloads.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>{q}</summary>
              <p>{a}</p>
            </details>
          ))}
        </section>
      </main>
      <footer className="wrap bar">
        <Brand />
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}
