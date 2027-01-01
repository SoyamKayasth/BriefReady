import {
  ArrowRight,
  ArrowUpRight,
  Check,
  CircleHelp,
  FileCheck2,
  FileText,
  Languages,
  ListChecks,
  MessageSquareText,
  MoveRight,
  ScanText,
  ShieldCheck,
  Sparkles,
  TriangleAlert,
  Plus,
  FileDown,
  LockKeyhole,
} from "lucide-react";
import "@fontsource-variable/plus-jakarta-sans/index.css";
import "@fontsource/caveat/latin-600.css";
import "./landing.css";

function LandingNav() {
  return (
    <>
      <nav className="landingNav" aria-label="Page sections">
        <a href="#how">How it works</a>
        <a href="#features">Features</a>
        <a href="#faq">FAQ</a>
      </nav>
      <a className="primary workspaceLink" href="/workspace">
        Open workspace <ArrowUpRight />
      </a>
    </>
  );
}

function Sample() {
  return (
    <figure
      className="sample"
      aria-label="Example of a client message turned into a project brief"
    >
      <div className="sampleGrid" />
      <div className="sheet">
        <div className="sheetTop">
          <FileCheck2 />
          Project brief<span>Draft</span>
        </div>
        <div className="sampleRow">
          <i>
            <Check />
          </i>
          <div>
            <b>Confirmed</b>
            <p>3-page bakery website</p>
          </div>
        </div>
        <div className="sampleRow unclear">
          <i>
            <CircleHelp />
          </i>
          <div>
            <b>Unclear</b>
            <p>Launch date — “soon”</p>
          </div>
        </div>
        <div className="sampleRow missing">
          <i>
            <span>···</span>
          </i>
          <div>
            <b>Missing</b>
            <p>Page names and content</p>
          </div>
        </div>
      </div>
      <div className="bubble">
        <div>
          <MessageSquareText />
          Client message
        </div>
        Can you build a <mark>3-page website</mark> for my bakery? Need it live{" "}
        <mark>soon</mark>!
      </div>
      <svg
        className="sketchArrow"
        viewBox="0 0 100 115"
        fill="none"
        aria-hidden="true"
      >
        <path
          d="M8 6C77 5 91 57 60 58C30 59 50 8 79 48Q92 67 71 103M60 84L70 105L91 92"
          stroke="currentColor"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <div className="sticky">
        <b>Ask next</b>What date do you need to go live?
      </div>
    </figure>
  );
}
function Landing() {
  return (
    <div className="landing">
      <section className="intro wrap">
        <div className="pitch">
          <div className="eyebrow">
            <Sparkles /> Built for freelancers
          </div>
          <h1>
            Turn client chats
            <br />
            into{" "}
            <em>
              clear briefs.
              <svg
                viewBox="0 0 320 18"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                <path
                  d="M4 15Q138 -4 315 9Q173 5 53 16"
                  fill="#ffb558"
                  stroke="#ffb558"
                  strokeWidth="3"
                  strokeLinejoin="round"
                />
              </svg>
            </em>
          </h1>
          <p>
            Paste a client message to see what’s confirmed, what’s missing and
            what to ask before you quote.
          </p>
          <div className="actions">
            <a className="primary" href="/workspace">
              Start a brief <ArrowRight />
            </a>
            <a href="/workspace?example=1">
              <FileText />
              Try an example
            </a>
          </div>
          <small>
            <ShieldCheck /> No sign-up required <span>·</span> Manual review
            available
          </small>
        </div>
        <Sample />
      </section>
      <section className="how" id="how">
        <div className="wrap">
          <div className="sectionLabel">How it works</div>
          <h2>From message to brief in three steps</h2>
          <div className="flow">
            {[
              {
                Icon: MessageSquareText,
                title: "Paste the request",
                body: "Start with a chat, an email or notes from a client call.",
              },
              {
                Icon: ScanText,
                title: "Check the details",
                body: "Trace each finding to the client’s words and flag gaps in scope.",
              },
              {
                Icon: ListChecks,
                title: "Share your brief",
                body: "Copy the brief, checklist and follow-up questions or export a document.",
              },
            ].map(({ Icon, title, body }, i) => (
              <div key={title}>
                <i>
                  <Icon />
                </i>
                <div>
                  <h3>{title}</h3>
                  <p>{body}</p>
                </div>
                {i !== 2 && <MoveRight />}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
function LandingDetails() {
  return (
    <div className="landing">
      <section id="features" className="featureList wrap">
        <div className="sectionLabel">Features</div>
        <h2>Know where the project stands</h2>
        <div className="benefits">
          {[
            {
              Icon: TriangleAlert,
              title: "Readiness and risks",
              body: "See which decisions need attention, from deliverables to approval.",
            },
            {
              Icon: MessageSquareText,
              title: "Scope changes",
              body: "Compare client replies with the brief before accepting extra work.",
            },
            {
              Icon: Languages,
              title: "Four languages",
              body: "Review English, Hindi, Marathi and Hinglish while keeping quotes in the original words.",
            },
            {
              Icon: FileDown,
              title: "PDF and Word exports",
              body: "Create a client copy on your device. Private notes and risk advice stay out.",
            },
          ].map(({ Icon, title, body }) => (
            <div key={title}>
              <Icon />
              <h3>{title}</h3>
              <p>{body}</p>
            </div>
          ))}
        </div>
      </section>
      <section id="faq" className="faq">
        <div className="wrap">
          <h2>Frequently asked questions</h2>
          {[
            [
              "Can I use BriefReady without AI?",
              "Yes. Choose manual review to select exact wording and build a brief yourself. In live AI mode, analysing a request shares the text with Google Gemini. Remove sensitive information first.",
            ],
            [
              "Where is my brief saved?",
              "Work stays in the current tab until you choose to save a draft in this browser. Anyone using the same browser profile can read a saved draft.",
            ],
            [
              "Will my client receive anything automatically?",
              "No. You decide what to copy, download and share. The readiness score is a guide, and you still need to confirm the scope with your client.",
            ],
          ].map(([q, a]) => (
            <details key={q}>
              <summary>
                {q}
                <Plus />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </section>
      <footer className="wrap bar">
        <strong className="brand">
          <i>
            <FileCheck2 />
          </i>
          BriefReady
        </strong>
        <small>
          <LockKeyhole />
          You control what you share.
        </small>
        <a href="#top">Back to top ↑</a>
      </footer>
    </div>
  );
}

export function LandingPage() {
  return (
    <>
      <header id="top" className="homeHeader">
        <div className="bar wrap">
          <strong className="brand">
            <i>
              <FileCheck2 />
            </i>
            BriefReady
          </strong>
          <LandingNav />
        </div>
      </header>
      <main>
        <Landing />
        <LandingDetails />
      </main>
    </>
  );
}
