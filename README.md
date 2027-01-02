<p align="center">
  <img src="client/public/logo.png" width="88" alt="BriefReady logo">
</p>
<h1 align="center">BriefReady</h1>
<p align="center"><strong>Turn unclear client requests into clear, actionable project briefs.</strong></p>
<p align="center">
  <img src="https://img.shields.io/badge/React-19-087EA4" alt="React 19">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6" alt="TypeScript 5">
  <img src="https://img.shields.io/badge/Node.js-22-317245" alt="Node.js 22">
  <img src="https://img.shields.io/badge/Express-5-334155" alt="Express 5">
  <img src="https://img.shields.io/badge/Gemini-Flash-5146CC" alt="Gemini Flash">
</p>

<p align="center">
  <a href="https://briefready-3f4x.onrender.com">
    <img src="https://img.shields.io/badge/LIVE_DEMO-OPEN_APP-4F46E5?style=for-the-badge"
         alt="Live Demo">
  </a>
</p>

<p align="center">
  <a href="#getting-started">Run locally</a> ·
  <a href="#application-screenshots">Screenshots</a> ·
  <a href="docs/SUBMISSION.md">Demo guide</a> ·
  <a href="docs/TESTING.md">Test report</a>
</p>

**BriefReady** helps freelancers and project teams check what a client actually requested before they quote. Review each decision beside the client's words, ask up to five priority questions and share a brief with a checklist of confirmed work. Start manually without an account or connect Gemini for a first pass.

![BriefReady review showing the original request, highlighted evidence, status counts and findings](docs/screenshots/evidence.png)

*The review workspace running a built-in synthetic example. Select Evidence to see the words behind a finding.*

## Table of contents

| Explore | Understand | Run and maintain |
| --- | --- | --- |
| [About](#about-the-project) · [Problem](#problem-statement) · [Solution](#proposed-solution) | [Technology stack](#technology-stack) | [Getting started](#getting-started) · [Environment](#environment-variables) |
| [Key features](#key-features) · [Classification](#requirement-classification) | [System architecture](#system-architecture) | [Scripts](#available-scripts) · [API](#api-reference) |
| [Workflow](#how-briefready-works) · [Example](#example-use-case) | [AI and NLP](#ai-and-nlp-implementation) | [Testing](#testing-and-quality-assurance) · [Deployment](#deployment-guide) |
| [Screenshots](#application-screenshots) | [Evidence verification](#evidence-verification-and-reliability) | [Privacy](#security-and-privacy) · [Troubleshooting](#troubleshooting) |
| [Limitations](#current-limitations) · [Roadmap](#future-roadmap) | [Folder structure](#project-folder-structure) | [Contributing](#contributing) · [Team](#team-and-acknowledgements) · [License](#license) · [Links](#contact-and-project-links) |

## About the project

A client might ask for a modern website “quickly” and mention online ordering “later.” A developer needs to know which features belong in the first release. A designer needs examples of what modern means to this client. A project manager needs a date and someone responsible for the content. BriefReady gives them one place to review the message and agree on what to ask next.

## Problem statement

Free-form messages mix definite requests, ideas, exclusions and unanswered questions. When an estimate treats all four as commitments, teams can miss deadlines, price the wrong deliverables or build features the client never wanted. Later replies can quietly change scope. Retracing a decision through chat history adds meetings and rework.

## Proposed solution

BriefReady ties a decision to its source wherever evidence exists. It separates gaps from commitments, keeps exclusions visible and derives a brief, a work checklist and follow-up questions from the same review. The reviewer checks the interpretation, edits details and decides which later changes to apply before sharing anything.

## Key features

| Area | What you can do |
| --- | --- |
| Intake | Paste from the clipboard, check the character count, clear the field or choose a website, mobile app, e-commerce, UI/UX or software sample. Use Ctrl+Enter or ⌘+Enter in the field when analysis is available. |
| Review | Filter by a status count or distribution segment. Switch between the request and replies, highlight a quote, hide the desktop source pane or open evidence in a mobile dialog. Add, edit and remove details. |
| Brief | Expand sections, edit supported entries inline, preview and copy individual sections or the full output. Undo and redo changes within the current tab. |
| Checklist | Tick grouped deliverables, inspect their evidence and track completion. Ticking a task leaves the underlying requirement unchanged. |
| Questions | Filter and copy questions, inspect the reason for each and use **Add answer** to compare a reply. Resolved decisions drop out of the question list. |
| Readiness and risks | Inspect category points, blockers, consequences and suggested mitigations. Keep internal advice separate from the client brief. |
| Reply comparison | Compare old and proposed wording side by side. Review the change summary, then apply individual choices. Pending changes remain available for review. |
| Sharing | Copy the brief, checklist, questions or combined output. Preview local PDF and editable Word (.docx) exports. Downloads include client-facing content and omit personal notes. |
| Interaction | Light, dark and system appearance, reduced motion, keyboard focus restoration, loading and empty states, recovery messages, retry and manual review. |

## Requirement classification

| Status | Description | Example |
| --- | --- | --- |
| Confirmed | The client clearly requested something and the wording supports it. | “Include a contact page.” |
| Unclear | The client mentioned something tentative, ambiguous or conflicting. | “It should look modern.” |
| Missing | A relevant decision has no supplied answer. | No launch date given. |
| Excluded | The client explicitly ruled something out. | “No online payments.” |

Internally, an exclusion is a `Confirmed` finding with `intent: "excluded"`. The interface counts it once, under Excluded. Missing items have no value or quote. Unresolved items remain **To be confirmed**. A personal suggestion is labelled **Added by user** and stays outside client copies.

## How BriefReady works

1. Open **Analyse a Requirement** on the landing page. **Try an Example** loads text without submitting it.
2. Enter the original wording and choose a review language. Correct empty or oversized input before continuing.
3. Choose **Analyse request** for extraction or **Review manually** to select evidence and add details yourself.
4. Check confirmed items, gaps, conflicts and exclusions against the source. Review flags and correct mistakes.
5. Inspect **Brief & checklist**, **Questions** and **Readiness & risks**. Copy questions for the client.
6. Use **Add client reply** to compare changes. **Accept** and **Reject** decide individual proposals. **Leave open** and **Clarify** keep them pending. **Keep out of scope** omits a proposal without creating a client exclusion.
7. Apply choices, review the refreshed brief, then copy or export it. Save explicitly if you want to resume on this device.

```mermaid
flowchart TD
  A["Enter and validate the request"] --> B{"Review mode"}
  B -->|Assisted| C["Extract and classify findings"]
  C --> D["Validate structure and verify quotes"]
  B -->|Manual| E["Select evidence or record a gap"]
  D -->|Unavailable or invalid| E
  D -->|Verified result| F["Review findings and unresolved items"]
  E --> F
  F --> G["Build brief, checklist and priority questions"]
  G --> H["Preview, copy or export"]
  G --> I["Compare a client reply"]
  I --> J["Review proposals and apply choices"]
  J --> F
```

## Example use case

> I need a modern website for my bakery. Include a home page, product gallery, contact form and mobile-friendly design. I might need online ordering later. I do not need online payments right now.

**Illustrative review.** This example shows how a reviewer could interpret the request. The fixture provider only accepts its own [prepared cases](tests/cases.ts).

| Brief entry | Reviewed content |
| --- | --- |
| Overview | Build a mobile-friendly website for the bakery. |
| Confirmed deliverables | Home page, product gallery, contact form and mobile-friendly layout. |
| To be confirmed | What “modern” looks like and whether ordering is part of launch. |
| Missing | Target date and who will supply copy and photos. |
| Excluded | Online payments for this release. |

The builder can check off the home page, gallery, form and responsive layout. Ordering stays off the checklist. Ask “Should customers place orders at launch?”, “What date should the site go live?” and “Who will supply the photos and copy?” before committing to an estimate.

## Application screenshots

Captured in Chrome with synthetic messages and the development fixture provider. The landing page has its own interactive illustration. The [full evidence view](docs/screenshots/evidence.png) appears above.

| [Landing page](docs/screenshots/landing.png) | [Request and sample projects](docs/screenshots/request.png) |
| --- | --- |
| ![Landing page with bakery preview](docs/screenshots/landing.png) | ![Request field and project samples](docs/screenshots/request.png) |
| **[Priority questions](docs/screenshots/questions.png)** | **[Brief and checklist](docs/screenshots/brief.png)** |
| ![Ranked follow-ups with reasons and actions](docs/screenshots/questions.png) | ![Page plan, login exclusion and completed task](docs/screenshots/brief.png) |

<details>
<summary>Compare a reply and inspect evidence on mobile</summary>

<p>Review a page-count change and a new photo responsibility independently. On a narrow screen, the source opens over the current finding.</p>
<img src="docs/screenshots/reply.png" width="66%" alt="Dark mode reply comparison with separate reject and accept choices">
<img src="docs/screenshots/mobile.png" width="26%" alt="Mobile evidence dialog highlighting the requested pages">

</details>

## Technology stack

| Layer | Technology | Purpose |
| --- | --- | --- |
| Client | React 19, TypeScript 5, Vite 7 | Page navigation, review state and production assets |
| Interface | CSS, Inter Variable, Lucide React | Responsive layout, typography, themes and controls |
| Server | Node.js 22, Express 5, tsx | JSON endpoints and production static hosting |
| Analysis | Google Gemini Flash via `@google/genai` | Structured extraction, questions, risk advice and reply interpretation |
| Text processing | Custom TypeScript rules | Source matching, coverage checks, conflicts and prioritization |
| Validation | Zod 4, shared TypeScript schemas | Request, model output, findings and draft contracts |
| Storage | In-memory React state and optional browser localStorage | Tab history, one saved draft and appearance preference |
| Documents | pdfmake, Noto Sans Devanagari, docx | Browser-generated PDF and Word files |
| Quality | Vitest, Supertest, Playwright, axe, ESLint, GitHub Actions | Contract, API, browser, accessibility and build checks |
| Delivery | npm workspaces, Vite build and Express | Local and self-hosted operation |

## System architecture

```mermaid
flowchart LR
  U["Reviewer"] --> UI["React workspace"]
  UI <-->|"Optional snapshot"| LS["Browser localStorage"]
  UI -->|"Manual entries"| S["Shared decision rules"]
  UI -->|"JSON"| API["Express and Zod"]
  API --> P["Provider service"]
  P <-->|"Live"| G["Gemini API"]
  P <-->|"Development only"| T["Synthetic fixtures"]
  P --> V["Schema, evidence and coverage checks"]
  V -->|"Findings or proposals"| UI
  API -->|"Error and manual option"| UI
  UI -->|"Reviewed decisions"| S
  S --> O["Brief, tasks, questions and risks"]
  O --> X["Clipboard, PDF or Word"]
```

The client owns the draft. Express validates each request independently and returns findings or proposals. Both workspaces import `shared` for consistent evidence and decision rules. Editing, ranking questions, checking tasks and exporting use local state without another model call. See [architecture decisions](docs/ARCHITECTURE.md).

## AI and NLP implementation

| Mode | Processing | Dependencies and connectivity | Limits |
| --- | --- | --- | --- |
| `manual` (default) | Reviewer selects phrases and records gaps in the browser. | No key or provider connection. The app must still load. | No automated extraction. |
| `fixture` | Express matches exact synthetic request or reply text and verifies prepared candidates. | Local development or tests, no key. | Known cases only. Disabled in production. |
| `live` | Express sends the source and review context to Gemini. | Server key, accessible model, internet and quota. | Latency, availability, costs and interpretation vary. |

**Input and prompt.** The original string is retained for offsets. The provider combines the [base policy](server/src/prompts/analysis-policy.json) and [advanced instructions](server/src/prompts/advanced-analysis-policy.json) with the source, language choice and relevant decision context. Auto, English, Hindi, Marathi and Hinglish are supported review choices. The interface and local guidance are in English. Sample buttons populate text without changing the prompt.

**Generation and validation.** The [Gemini adapter](server/src/gemini.ts) requests JSON with a schema derived from Zod. It checks the finish reason and parses text parts. The [provider service](server/src/provider.ts) enforces the full schema, including a maximum of 80 candidates. [Coverage rules](server/src/coverage.ts) check for gaps and ambiguous modifiers. Selected schema, grounding or language failures can trigger one correction within the original timeout. Provider errors surface as recovery options. Manual review is the fallback. There is no local language model.

**Priority.** Questions come from unresolved findings. Conflicts rank first, then blockers and decisions about goals, features, deliverables and constraints. Deadlines, responsibilities, approvals, style and other details follow. Source position and decision key break ties. Duplicate question text and keys are filtered before the five-question limit.

**Readiness.** The [rubric](shared/src/review.ts) weights objectives, schedule, ownership and approval at 15 points each, deliverables and features at 20 each. Within a category, verified unflagged confirmations earn full credit and unflagged unclear items earn half. Missing, conflicting, flagged or unverified items earn zero. Unassessed categories earn zero. This measures recorded decisions only. It cannot establish feasibility or client approval.

## Evidence verification and reliability

- **Locate the quote.** Match the stated source ID and phrase. A whitespace-normalized match maps back to the original text. Spans use JavaScript UTF-16 offsets with an exclusive end. Repeated occurrences can require a reviewer to select the intended one.
- **Check the meaning.** Rules examine value wording, quantities, actors, tentative language and negation. Unsupported claims may be flagged, downgraded or rejected. Same-key decisions are reconciled to avoid duplicate work and expose conflicting claims.
- **Protect the checklist.** Only active, accepted, confirmed, actionable, required features or deliverables with valid proof and no flags qualify. An exclusion, a personal note or a missing detail cannot become a task by itself.
- **Protect revisions.** Prior decisions must pass evidence checks before reply analysis. A comparison based on stale decisions must be regenerated. An accepted replacement supersedes its earlier decision.

A matching phrase proves the words occurred. It cannot establish that the model understood the client. Check the surrounding sentence, especially for conditional requests and changes of responsibility.

## Project folder structure

```text
.
├── client/
│   ├── public/                 Logo, illustration and font licenses
│   ├── src/
│   │   ├── main.tsx            Page selection and workspace loading
│   │   ├── Landing.tsx         Homepage and interactive example
│   │   ├── Intake.tsx          Request entry and samples
│   │   ├── Workspace.tsx       Draft, history and API calls
│   │   ├── Analysis.tsx        Findings, evidence and outputs
│   │   ├── Editor.tsx          Detail editing and proof selection
│   │   ├── Replies.tsx         Reply review and choices
│   │   ├── Insights.tsx        Readiness and risk UI
│   │   ├── UI.tsx              Shared controls
│   │   ├── documents.ts        PDF and Word generation
│   │   └── storage.ts          Local snapshot validation
│   └── vite.config.ts          Development proxy
├── server/src/
│   ├── start.ts                Listener and production assets
│   ├── app.ts                  Middleware, routes and safe errors
│   ├── prompts/                Gemini analysis policies
│   ├── gemini.ts               Prompt and SDK adapter
│   ├── provider.ts             Extraction, verification and fixtures
│   └── coverage.ts             Request coverage rules
├── shared/src/
│   ├── index.ts                Schemas, evidence, comparison and outputs
│   └── review.ts               Readiness and scope impact
├── tests/                      Unit, browser, evaluation and live checks
│   └── fixtures/               Shared golden requests, replies and expectations
├── docs/                       Design notes, reports and screenshots
├── .github/workflows/checks.yml
├── .env.example
├── package.json
└── package-lock.json
```

## Getting started

Use Git, **Node.js 22.22+ on the 22.x line** and npm. The local verification used Node 22.22.2 and npm 10.9.7. Chrome is needed for the default browser checks. Manual review needs no API key, database or model download.

### Install and run

The Git remote spells the repository `BreifReady`. The command below names the local directory `BriefReady`.

```bash
git clone https://github.com/SoyamKayasth/BreifReady.git BriefReady
cd BriefReady
npm ci
npm run dev
```

Run commands at the repository root. In Windows PowerShell, use `npm.cmd` in place of `npm` if script execution is blocked. Keep the lockfile and `.npmrc` together. The server loads its policies from `server/src/prompts/`.

Open [the landing page](http://127.0.0.1:5173/) or [the workspace](http://127.0.0.1:5173/workspace). Check [API health](http://127.0.0.1:3000/api/health). Vite proxies `/api` to Express. To run separately, use `npm run dev -w server` and `npm run dev -w client` in two terminals **instead of** the combined command. Stop with Ctrl+C.

**First review.** Enter “Build a website. No login.” Choose **Review manually**, select “Build a website”, choose **Add detail**, check its meaning and save. Record “No login” as an exclusion. Inspect the checklist to see which work qualifies.

### Configure assisted review

Stop the development servers. Create the root `.env` only if it is missing.

```powershell
# Windows PowerShell
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
```

```bash
# macOS or Linux
test -f .env || cp .env.example .env
```

- **Synthetic demo** — Set `AI_MODE=fixture`, restart with `npm run dev` and choose **Load example** → **Analyse request**. The five project templates are ordinary text and may fall outside the fixture set.
- **Live Gemini** — Obtain a key for an authorized project in [Google AI Studio](https://aistudio.google.com/apikey). Edit the following entries locally. Put the key after the empty equals sign. Choose a structured-output model available to your account.

```dotenv
AI_MODE=live
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
```

Restart both workspaces. Check that health returns `live` and `available: true`, then submit a synthetic example and inspect its quotes. Health checks provider configuration only. A successful analysis verifies actual access. Return to `AI_MODE=manual` to disable provider calls.

## Environment variables

[Environment template](.env.example) · Values below reflect the checkout defaults or safe examples. Only `VITE_API_BASE_URL` belongs in public client configuration.

| Variable | Required | Description | Example |
| --- | --- | --- | --- |
| `PORT` | No | Express listener and Vite proxy target | `3000` |
| `CLIENT_ORIGIN` | For a separate client origin | Exact permitted scheme, host and port. Development defaults to the example. | `http://127.0.0.1:5173` |
| `AI_MODE` | No | Defaults to manual. Also accepts live or development fixture mode. | `manual` |
| `GEMINI_API_KEY` | Live only | Backend credential. Leave empty for manual review. | Empty |
| `GEMINI_MODEL` | Optional for app | Server model ID. The example is the code default. Set explicitly for golden live tests. | `gemini-3.8-flash` |
| `AI_TIMEOUT_MS` | No | Shared analysis and correction time budget in milliseconds | `20000` |
| `RATE_LIMIT_PER_MINUTE` | No | In-memory request limit per IP for analysis | `10` |
| `VITE_API_BASE_URL` | Split hosting only | Public API origin without trailing slash or `/api`. Empty uses relative URLs. | Empty |
| `NODE_ENV` | No | Production disables fixtures. `npm start` enforces production behavior. | `production` |
| `CI` | No | A truthy value selects Playwright Chromium for browser and smoke tests. | `true` |

## Available scripts

| Root command | Action |
| --- | --- |
| `npm run dev` | Start Express and Vite together with concurrently |
| `npm run dev -w client` | Start Vite alone |
| `npm run dev -w server` | Start the watched TypeScript backend alone |
| `npm run typecheck` | Check TypeScript without emitting files |
| `npm run lint` | Run ESLint |
| `npm run build` | Type-check, then build the client |
| `npm run build -w client` | Build only the Vite assets in `client/dist` |
| `npm start` | Serve the built app and API using Node and tsx |
| `npm test` | Run the Vitest unit and HTTP suites |
| `npm run eval` | Evaluate prepared cases and rewrite [evaluation.json](docs/evaluation.json) |
| `npm run test:e2e` | Run Playwright against isolated fixture servers |
| `npm run smoke` | Check the built production app, browser behavior, logs and bundle |

Use `npm start` after building for a local production preview. There is no separate preview script.

## API reference

The [Express application](server/src/app.ts) exposes three JSON endpoints. No app login or bearer token is required. The Gemini credential stays on the server. Send `Content-Type: application/json` for POST requests. The JSON parser limit is 256 KB. Unknown fields in strict request objects fail validation. Allowed CORS preflights return 204.

| Method and path | Request | Success (HTTP 200) |
| --- | --- | --- |
| `GET /api/health` | No body | Mode and configured provider availability |
| `POST /api/analyze` | Request source, revision, optional language | Revision, findings, warnings and request ID |
| `POST /api/replies/analyze` | Reply, prior sources, current decisions, revision, optional language | Revision, proposals, warnings and request ID |

### Health

```json
{ "mode": "manual", "available": false }
```

This is the expected default. The health endpoint bypasses the analysis rate limiter.

### Analyze a request

Use a nonnegative integer revision, a nonblank ID of at most 100 characters and nonblank request text of at most 10,000 characters. Optional `language` accepts `Auto`, `English`, `Hindi`, `Marathi` or `Hinglish`.

```json
{
  "revision": 0,
  "language": "English",
  "request": { "id": "r", "text": "Build three pages." }
}
```

Fixture response with shortened identifiers.

```json
{
  "revision": 0,
  "findings": [{
    "id": "f1", "key": "site.pages", "category": "deliverable",
    "label": "Pages", "value": "Build three pages",
    "status": "Confirmed", "intent": "required",
    "reason": "Scope changes design and build effort.",
    "question": null,
    "evidence": { "sourceId": "r", "quote": "Build three pages", "occurrence": 0 },
    "spans": [{ "sourceId": "r", "start": 0, "end": 17, "quote": "Build three pages" }],
    "flags": [], "active": true, "accepted": true, "actionable": true
  }],
  "warnings": [],
  "requestId": "req1"
}
```

### Compare a client reply

Include 1–100 prior sources, starting with the original request followed by replies. All IDs, including the new one, must be unique. The new reply allows 5,000 characters. Combined source text is limited to 30,000. Supply up to 200 active, accepted findings that verify against the earlier sources. Use the current draft revision.

The following browser example uses `analysis` for the parsed response above and assumes same-origin hosting.

```js
const response = await fetch("/api/replies/analyze", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({
    revision: 1,
    sources: [{ kind: "request", id: "r", text: "Build three pages." }],
    currentDecisions: analysis.findings,
    reply: { id: "s", text: "Make that five pages. I will send the photos." }
  })
})
const comparison = await response.json()
```

Response excerpt showing the two fixture operations. Each full [proposal](shared/src/index.ts) also carries an ID, base revision, nullable previous finding, proposed finding, evidence spans, conflict text and nullable disposition.

```json
{
  "revision": 1,
  "proposals": [
    { "operation": "replace", "decisionKey": "site.pages" },
    { "operation": "new", "decisionKey": "photos.owner" }
  ],
  "warnings": [],
  "requestId": "req2"
}
```

Operations are `new`, `clarify`, `replace`, `exclude` and `conflict`. The reviewer can reject the page increase while accepting ownership of the photos. The API does not persist either choice.

### Errors

```json
{
  "code": "INPUT",
  "message": "Check input and size limits.",
  "requestId": "req3",
  "retryable": false
}
```

| HTTP | Codes | Meaning |
| --- | --- | --- |
| 400 | `ORIGIN`, `BODY`, `INPUT`, `EVIDENCE` | Disallowed origin, malformed JSON, invalid fields or inconsistent prior evidence |
| 404 | `ROUTE` | Unknown API route |
| 413 | `BODY`, `INPUT`, `LIMIT` | Body, field or aggregate size exceeded |
| 422 | `EXAMPLE`, `BLOCKED`, `PROOF` | Unknown fixture, provider refusal or unverifiable result |
| 429 | `RATE`, `PROVIDER_LIMIT` | Application or Gemini throttling. Observe `Retry-After`. |
| 502 | `UPSTREAM` | Provider failure |
| 503 | `CONFIG`, `MODEL_UNAVAILABLE` | Missing or invalid configuration, manual mode or temporary model outage |
| 504 | `TIMEOUT` | Analysis exceeded the time budget or Gemini timed out |

Origin checks apply to all API routes. Both analysis routes share the provider errors. Prior evidence and aggregate source checks apply to reply comparison. Use the error code and request ID when reporting an issue. Keep source text private.

## Testing and quality assurance

A clean install of the tracked application on Windows with Node 22.22.2, npm 10.9.7 and Chrome produced the following results during documentation verification.

| Check | Result | Scope |
| --- | --- | --- |
| `npm ci` and `npm run lint` | Passed | Locked dependencies and ESLint |
| `npm run build` | Passed | TypeScript and production build. Rollup warned about Zod annotations and the large lazy-loaded pdfmake chunk. |
| `npm test` | 45 passed in 6 files | Contracts, classification, Gemini adapter, API errors, evidence, reply logic and regression cases |
| `npm run eval` | 20/20 passed, 38 matching quotes | Synthetic golden cases, including gaps, contradictory instructions and exclusions |
| `npm run test:e2e` | 26 passed | Navigation, review, comparison, storage, failure recovery, accessibility checks and exports |
| `npm run smoke` | Passed | Production fixture guard, health, safe errors and logs, escaping and client bundle checks |

The normal suite uses synthetic data. Both evaluators read the same [20 golden cases](tests/fixtures/golden-cases.json). Fixture results measure consistency against prepared cases. The [separate live test report](docs/TESTING.md) records an earlier Gemini run using `gemini-3.5-flash-lite` with seven findings and two reply proposals. No live quota was used for the documentation checks.

### Reproduce the checks

Keep ports 5327, 5328 and 5342 free. Use installed Chrome locally. The [CI workflow](.github/workflows/checks.yml) uses Chromium with `CI=true` and `npx playwright install --with-deps chromium` on Linux. Run after `npm ci`.

```bash
npm run lint
npm run build
npm test
npm run eval
npm run test:e2e
npm run smoke
```

The evaluator rewrites its report. Review that diff before committing. Browser checks include 360, 768, 1024 and 1440 CSS pixels and selected axe scans. Automated checks cannot replace screen reader and physical device testing.

<details>
<summary>Optional live Gemini checks — use authorized credentials and expect possible charges</summary>

Set live mode, key and model in the root environment file. The first command uses the running development servers. The other two exercise the backend directly. Choose a fresh lowercase run label for the last command, which creates a report under `docs/`.

```bash
node tests/live.mjs
node --env-file=.env --import tsx tests/live-v2.mjs
node --env-file=.env --import tsx tests/golden-live.mjs review-01
```

Use synthetic messages only. Inspect any generated report for sensitive material before sharing it.

</details>

## Deployment guide

**Locally tested production path.** Use a Node host with the full checkout, including the server policies, the shared workspace, tsx and development dependencies. Stop the development backend before reusing its port.

```bash
npm ci
npm run build
npm start
```

Express listens on all interfaces in production and serves `client/dist`, `/workspace` and `/api`. Open [the local production app](http://127.0.0.1:3000/) and verify health, a direct workspace refresh and a synthetic manual review. Production forces fixture mode off.

**Suggested hosting configuration.** Public deployment was not verified. Terminate HTTPS at a trusted proxy, preserve the Host header, restrict direct backend access and disable request-body logging and API caching. Check how the proxy affects IP throttling. Start in manual mode and secure the API before enabling paid requests.

For separate hosting, set `VITE_API_BASE_URL` before building and publish `client/dist` with a rewrite for `/workspace` to `index.html`. Set `CLIENT_ORIGIN` to the exact frontend origin on Express. Allow outbound access from the server to Gemini for live mode. Roll back by restoring the previous tested checkout, lockfile and environment. The repository supplies no Docker setup or hosted deployment configuration.

## Security and privacy

- **Before submission** — Remove names, secrets and confidential details. Manual review keeps the message in the browser. Live mode sends the current source through Express to Gemini. For replies, the API receives prior sources and decisions to verify evidence. The model receives the reply and a reduced decision context. Read the [responsible design notes](docs/RESPONSIBLE_DESIGN.md) before using client data.
- **In the browser** — Draft edits live in memory by default. **Save on this device** writes one unencrypted snapshot to `briefready.v1`, including sources, notes, checklist state and pending comparisons. Resume validates the draft and its evidence. Undo history stays in the tab. Theme preference uses `briefready.theme` separately.
- **When sharing** — Review the preview. Personal notes and internal advice stay out of the client output. Clearing a draft cannot recall clipboard contents or delete downloaded files.
- **At the API** — Helmet, origin checks, no-store responses, body limits, Zod validation, rate limiting and timeouts reduce exposure. React displays client content as text. Errors use request IDs and controlled messages. Origin checks allow same-host requests and an explicitly allowed origin. Requests without an Origin header can still reach the API.
- **Credentials and access** — Keep `.env` out of Git. Never put credentials in `VITE_` variables. There is no built-in user authentication. Add access controls and spending limits before exposing a live endpoint.

## Troubleshooting

| Symptom | Likely cause | What to do |
| --- | --- | --- |
| Install fails or PowerShell blocks npm | Wrong Node version, missing npm settings or script policy | Check `node -v`, use `npm.cmd ci` on Windows and keep the checked-in `.npmrc` and lockfile together. |
| Vite or Express cannot start | Port already in use | Free 5173 or 3000. If changing `PORT`, restart both workspaces. |
| Workspace shows manual mode only | API offline, manual default or blank server key | Open `/api/health`, check the root environment file and restart the backend. |
| Fixture rejects a request | Text does not exactly match a prepared case | Choose **Load example** or use manual or live mode. |
| Cross-origin request refused | Client and allowed origins differ | Match scheme, hostname and port exactly. Rebuild after changing the public API base. |
| Live analysis returns 429, 503 or 504 | Quota, access, model availability or timeout | Check the error code, project access and model ID. Respect the retry delay or continue manually. |
| An answer fails verification | Invalid structured output or unsupported evidence | Retry once or select the source phrase manually. Keep uncertain details open. |
| Copy or save fails | Browser permission or storage limit | Use selectable text for copying. Keep the tab open and export before clearing storage. |
| Build, smoke test or browser launch fails | Missing development dependencies, build assets or browser | Run a full `npm ci` and `npm run build`. Check Chrome or CI Chromium and the test ports. |

## Current limitations

- Evidence matching and language rules can miss context, implicit contradictions or differently worded duplicates. Review complex requests with the client.
- Live extraction depends on provider access and quota. Fixture mode is limited to prepared examples. Manual mode requires a reviewer to enter findings.
- A single browser snapshot offers no cross-device sync, project archive or simultaneous team editing. The application has no server database.
- The question panel shows at most five unresolved priorities at once. Review the full findings list for remaining gaps.
- The readiness rubric does not estimate effort, cost or delivery dates.

## Future roadmap

Checked items are available today. Unchecked items are proposals for discussion.

- [x] Source-linked review, ranked questions and selective reply comparison
- [x] Multilingual review, readiness breakdown and risk guidance
- [x] Local draft recovery and PDF and Word exports
- [ ] Multiple named projects with restorable versions
- [ ] Authenticated team review and explicit client sign-off
- [ ] Additional language evaluation sets and an optional local model adapter
- [ ] Opt-in export of approved tasks to issue trackers

## Contributing

1. Fork the [repository](https://github.com/SoyamKayasth/BreifReady) and clone your fork. Confirm `origin` points to your fork with `git remote -v`.
2. Create a focused branch and install the locked dependencies.

```bash
git switch -c feature/review-improvement
npm ci
```

3. Follow the existing TypeScript and ESLint conventions. Keep provider code in the server, shared rules in `shared` and presentation in the client. Use synthetic examples and add a regression test for changed behavior.
4. Run the [validation sequence](#reproduce-the-checks). Review generated files and stage only intended changes. Stage new files explicitly after reviewing them.

```bash
git diff --check
git add -p
git diff --cached
git commit -m "Improve requirement review"
git push -u origin feature/review-improvement
```

5. Open a pull request describing the problem, behavior, checks and any privacy implications. Include redacted screenshots for interface changes.

## Team and acknowledgements

**Lambda Legends** developed BriefReady. The project builds on React, Vite, Express, Zod, the Google Gen AI SDK, Lucide, pdfmake, docx, Vitest, Playwright and axe. Font licenses are included in [client/public](client/public/).

## License

No project license has been specified. Third-party dependencies and fonts retain their own licenses.

## Contact and project links

- [GitHub repository](https://github.com/SoyamKayasth/BreifReady) · [Report an issue](https://github.com/SoyamKayasth/BreifReady/issues)
- [Architecture](docs/ARCHITECTURE.md) · [Progress](docs/PROGRESS.md) · [Testing](docs/TESTING.md) 
- [Feedback study](docs/FEEDBACK.md) · [Disclosures](docs/DISCLOSURES.md) · [Final report](docs/FINAL_REPORT.md)
