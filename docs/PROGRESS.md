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
