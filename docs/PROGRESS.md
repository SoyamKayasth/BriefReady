# BriefReady development log

Build window confirmed by requester. Fresh workspace with only the master specification, no Git history or existing application. Node 22.22.2, npm 10.9.7. No provider credential detected.

## Plan
1. Lock shared contracts, exact proof rules and synthetic labels. Run schema and mapping tests.
2. Implement manual intake through copy. Verify with Chromium.
3. Connect validated HTTP endpoints and the AI provider. Test controlled success and failure.
4. Rank questions and reconcile independent reply decisions. Check atomic changes.
5. Add opt-in persistence and validate keyboard, privacy and responsive behavior.
6. Evaluate labelled cases, run clean checks, smoke production and document handoff.

## 01 complete
Defined contracts, raw UTF-16 matching, context checks and 20 pre-labelled synthetic cases. npm 10 failed resolving optional Vitest peers, retried with .npmrc legacy-peer-deps. node node_modules/vitest/vitest.mjs run tests/unit passed 3/3. Next manual vertical slice.

## 02 complete
npm run typecheck passed after fixing inferred regex array type. npm run test:e2e passed manual evidence, unsupported edit and real clipboard readback in Chrome. Test now confirms meaning and normalizes Windows clipboard CRLF. Switched harness to in-process Vite for reliable cleanup. Next HTTP and provider validation.

## 03 complete
npm test 7 passed, npm run typecheck passed. Controlled HTTP responses verified correction budget, unknown evidence, timeout, quota and availability. Initial provider configured for structured output. No key or paid authorization, live smoke pending. Next selective updates and priorities.

## 04 complete
npm test 9 passed, npm run typecheck passed. HTTP fixture to atomic local apply covered explicit choices, rejection equality, independent photo ownership, stale and double application. Ranked scope before dates and style. Next persistence and accessibility.

## 05 complete
npm run test:e2e passed 9 Chrome tests with real Express fixture mode. Fixed Escape focus restoration. Covered 360, 768, 1440 and 720 CSS px reflow proxy for zoom, desktop axe, opt-in save, blocked and corrupted storage, clear and cancellation. Next clean evaluation and handoff.

## 06 complete locally
npm ci installed 302 packages. npm run typecheck, npm run lint, npm test (11), npm run test:e2e (13), npm run eval (20 cases, 38/38 spans, 0 unsupported tasks), npm run build and npm run smoke passed. Verified standalone development via npm run dev with a process-only AI_MODE=fixture setting. After fixing IPv4 binding and development origin checks, Chrome loaded the real proxy and received seven synthetic findings. Retested HTTP, lint, types and production smoke. Results and limitations in TESTING.md and evaluation.json. Handoff in README.md and SUBMISSION.md.

Next external gates require authorized live provider access and spending approval, human review, volunteer research and a publishing decision. No external release, Git commits, volunteer claims or paid API calls.

## Previous provider test before migration
User configured a server key and authorized a live workflow test. Restarted development in live mode and confirmed model lookup. The provider rejected a JSON schema with allOf on the decision key. Replaced redundant regex constraints with a single equivalent pattern and added an SDK schema regression. Live Chrome analysis then reached a provider limit. A diagnostic run confirmed HTTP 429 insufficient_quota. Stopped live calls. No generated findings, reply proposals or end-to-end live success claimed. This historical result does not describe Gemini availability.

With an authorized Gemini key configured, run node tests/live.mjs against the running live development server. This opt-in Chrome test uses a synthetic request and reply and may incur API charges. It checks evidence, exclusions, question editing, selective acceptance, copying, saving, resuming and clearing in an isolated browser context.

## Gemini migration
Updated the master provider and two configuration entries. Compared the other JSON fields to the original Git version and confirmed equality, including all six phases and golden cases. Replaced the previous dependency with @google/genai 3.12.0. The reusable server service handles initial findings, follow-up candidates and replies. The application still verifies evidence, ranks questions and applies decisions locally. Updated privacy notices, environment settings, tests and setup guides.

Clean npm ci succeeded. npm test passed 21 tests with controlled SDK transport and npm run test:e2e passed 15 browser checks including missing-key and 429 recovery. npm run eval passed 20 synthetic cases with 38 matching quotes. Lint, typecheck, production build and smoke checks passed. Live Gemini testing remains pending a key and authorization. No Gemini request was sent externally.

## Live Gemini verification
Restarted with the user-provided key. Gemini 3.8 Flash returned 503 and later timed out. Set the local GEMINI_MODEL override to gemini-3.5-flash-lite. Fixed Gemini grammar complexity without relaxing Zod validation, clarified ownership instructions, distinguished temporary 503 failures from configuration errors and fixed sentence boundary handling. The final node tests/live.mjs run passed both API calls and all UI checks, including five matching spans, selective acceptance and persistence. See TESTING.md for measurements and limits.

## Live golden evaluation, 1 January 2027
Final run with gemini-3.5-flash-lite met all 20 minimum behaviors across 25 messages. Two corrective calls, 40/40 matching active spans and no unsupported checklist entries. Rechecked 33 unit/integration and 15 browser tests, lint, typecheck, build and production smoke. See TESTING.md for earlier failures, recovery and question relevance limits.

## BriefReady 2.0, 1 January 2027

The separate BriefReady_v2.0_Master_Prompt.json extends the original six phases. The original master and the v1 device storage key are unchanged.

### Phase 07 · Readiness

Added a six-area weighted score and points breakdown derived from active, accepted decisions. Critical unresolved decisions remain visible. Added tests for legacy drafts, invalid proof, exclusions, partial credit and flags.

### Phase 08 · Scope comparison

Added impact and reasoning to individual proposals. Clarify keeps the proposal pending. Keep out of scope drops the proposed change without inventing an exclusion or undoing previously accepted work. Checked selective decisions and a mixed-language payment addition.

### Phase 09 · Risk analysis

Added optional structured Gemini advice to the existing extraction and reply calls. Each item is linked to verified proof or a Missing decision. A local rule provides guidance when advice is absent. Checked severity, bounds, invalid proof and private output.

### Phase 10 · Document downloads

Added a client copy preview and local PDF and Word downloads. Verified Unicode, literal text, saved checklist state, exclusion of raw messages and browser download contents after resume.

### Phase 11 · Language support

Added Auto, English, Hindi, Marathi and Hinglish to requests, replies and optional saved drafts. Extended checks for negation, quantities, ownership and tentative wording. Verified three additional languages and a mixed Hindi and English reply with live Gemini. Workspace controls remain in English.

### v2 verification complete

Clean installation, 44 unit and integration tests, 18 browser tests, lint, typecheck, production build and smoke passed. The controlled evaluation passed 20/20 after aligning three expected question orders with the existing coverage rules. The live Gemini suite met the 20 minimum behaviors after one 503 retry, with 40/40 exact spans. The live bakery workflow and multilingual checks passed. See [verification details](TESTING.md) for the original failure, retry evidence, test changes and remaining limitations.

## Landing page

Added the responsive homepage, illustrated sample brief, workflow guide, feature overview and privacy FAQ. The initial homepage included the form below the introduction. Plus Jakarta Sans and Caveat are bundled locally with their licenses.

Verified the homepage in Chrome at 360 and 1440 pixels, including desktop accessibility checks. The browser harness now waits for fixture backend readiness after an initial startup race. All 20 browser tests and 44 unit and integration tests passed, along with lint, typecheck, build and production smoke.

## Separate workspace page

The homepage at / contains the introduction, workflow guide, features and FAQ. Start a brief and Open workspace navigate to /workspace. Try an example uses /workspace?example=1 and fills the request without submitting it. Saved draft recovery and analysis stay on the workspace page. The production server serves direct workspace visits and refreshes. Chrome navigation tests cover both links, browser Back, refresh and example loading at 360 and 1440 pixels.

## Interface redesign

The audit found overlapping status counts, a long review screen, a single template, no redo and a single server response with no progress stream. The rollout kept the Express and shared logic intact.

1. Replaced the previous marketing typography with locally hosted Inter and shared appearance tokens. Added light, dark and system controls, a responsive menu, an interactive sample and privacy information.
2. Added five sample types, clipboard input, clear, keyboard submission, request validation and cancellable processing with manual recovery. Separated the workspace bundle from the landing entry point.
3. Added mutually exclusive status counts, filtering, a distribution bar, a collapsible desktop source panel, message navigation, source highlights and evidence cards.
4. Reused the verified editor inside expandable brief sections. Added section copy, grouped checklists, completion feedback, redo, question filters and a reply path for answers.
5. Added before and after comparisons, a summary before applying choices and accessible loading and feedback states. Kept private notes, exclusions and checked work separate.
6. Verified desktop and mobile interactions, fixed long evidence wrapping and reviewed local Chrome previews. See [testing](TESTING.md).

## Redesigned workflow with live Gemini

On 1 January 2027 the final Chrome run passed both Gemini calls and all five source-span checks. Verified dark mode, status counts, mobile evidence, risk guidance, question edits, selective acceptance, undo and redo, inline editing, checklist, local save and resume, preview, PDF and Word content and clearing. Improved the multilingual exclusion prompt and bounded correction after a Marathi exclusion was left unresolved. Hindi, Marathi, Hinglish and the mixed-language payment reply passed after separate availability retries. The [testing report](TESTING.md) includes exact observations and earlier failures.
