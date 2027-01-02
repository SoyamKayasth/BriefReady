# Architecture and decisions

The React client holds a versioned draft. Its reducer replaces immutable snapshots, and tab-local undo holds prior states. Derived selectors recompute brief sections, eligible tasks and ranked questions. Copies never require another model. HTML is rendered as escaped React text. Express validates bounded JSON and serves the built client. Development uses the Vite proxy. No database, sending service or background agent is present.

| Commitment | Implementation | Check |
|---|---|---|
| Paste, edit, copy | client/src/main.tsx and Editor.tsx | tests/browser/review.spec.ts |
| Proof check | shared/src/index.ts matches, verify, prove and reconcile | tests/unit/contracts.test.ts and tests/eval.ts |
| AI intent and evidence | server/src/gemini.ts, server/src/provider.ts and server/src/prompts/ | tests/unit/gemini.test.ts and tests/unit/http.test.ts |
| Priority questions and filtered work | shared selectors | tests/unit/replies.test.ts |
| Selective replies | client/src/Replies.tsx, compare and apply | HTTP and Chrome reply tests |
| Explicit save and clear | client/src/storage.ts and main.tsx | Chrome storage tests |

## API

GET /api/health returns mode and available. POST /api/analyze accepts

```json
{"revision":0,"request":{"id":"r","text":"Build a website."}}
```

POST /api/replies/analyze accepts

```json
{"revision":1,"sources":[{"kind":"request","id":"r","text":"Build a website."}],"currentDecisions":[],"reply":{"id":"s","text":"Home, Menu and Contact only."}}
```

Pass active findings as currentDecisions when present. Successful responses include revision, requestId, warnings and either findings or proposals. Errors contain a safe message, code, requestId and retryable. Invalid data returns 400, size 413, failed proof 422, rate 429 with Retry-After, upstream 502, unavailable 503 and timeout 504. Server body limit is 256 KiB. UTF-16 limits are 10,000 per request, 5,000 per reply and 30,000 total. Model output is capped at 80 candidates and 12,000 output tokens.

## Trust and reconciliation

Express creates a reusable Gemini service only in live mode with a nonempty GEMINI_API_KEY. GEMINI_MODEL defaults to gemini-3.8-flash. The official @google/genai SDK calls models.generateContent with a JSON MIME type, a Zod-derived responseJsonSchema and the request abort signal. The wire schema omits string constraints, array length and numeric bounds to limit grammar complexity. The local Zod parser enforces the full contract, including bounded strings and patterns, before proof checking. Gemini drafts follow-ups and impact explanations in the extraction and reply calls. Shared selectors own priority, deduplication and the five-question cap. The system instruction comes from the base and advanced policies in `server/src/prompts/` plus decision-key and status constraints. Both golden evaluators read `tests/fixtures/golden-cases.json` in the order used by the fixture labels in `tests/cases.ts`. The model receives untrusted text, no tools and no authority to assign offsets, identifiers, priorities or acceptance. One correction is allowed for invalid output. The SDK retry count is zero. Timeouts, cancellation and quota failures bypass correction.

Exact substring search takes precedence. If that fails, runs of whitespace collapse to one space with an index map to raw UTF-16 boundaries. Repeated quotes need a valid occurrence or manual selection. The UI highlights the original slice, retaining surrounding text. Negation, actor, number, vague language and conditional checks can downgrade a claim. Conflicts on one decision key retain spans. A different milestone needs a different key. A matching phrase alone cannot establish scope.

Only supported active required builder features and deliverables enter the checklist. Notes remain separate. Unresolved items are ranked by conflict, scope and blockers, timing, ownership, approval and style, then source and key. Reply comparison validates prior spans and forwards only current key, category, status, intent and value with the new reply. Choices are applied locally against the revision. Accepted replacements supersede old findings. Rejecting a decision leaves its original in force. Source text is immutable, including rejected clauses within a partially accepted reply. Inspect accepted findings to determine which parts count.

Gemini 3.8 Flash is a configurable starting point for structured output. No empirical recommendation is available. Before choosing a deployment model, compare at least two supported IDs against the same 20 redacted inputs, recording semantic omissions, schema and quote failures, tokens, latency, actual cost and applicable data controls. A live Chrome test passed with the local gemini-3.5-flash-lite override. Broader model comparison remains pending.



## Version 2.0

Both analysis routes accept an optional language enum. The Gemini adapter reads the v1 system policy and v2 instructions. It requests optional per-decision risk advice in the same structured response. The existing validation and evidence pipeline applies before display. A verified quote establishes the underlying decision only. Consequences and mitigations are suggestions. Advice cannot create tasks, set priorities or change the score.

shared/src/review.ts calculates the six weighted means on demand. Confirmed and verified decisions earn full credit, unclear ones half. Missing, unassessed, conflicting and flagged decisions earn zero. Scope impact uses the compared decisions, operation, category and complexity indicators. Ratings describe possible effort without estimating prices or dates.

client/src/Insights.tsx shows the breakdown, risk evidence and export preview. client/src/documents.ts loads pdfmake or docx on demand, using the same groups, lines, tasks and questions as plain text. Local Noto fonts support Devanagari in PDF. Word uses the reader's installed fonts. Downloads use temporary blob URLs. No document endpoint or persistent export cache is needed. Optional language and risk fields keep old drafts readable.

## Interface and navigation

The entry point serves the landing page immediately and loads Workspace.tsx on demand for /workspace. The workspace owns snapshots, edit history, active evidence, save state, network cancellation and manual recovery. UI.tsx supplies appearance, branding and status components. Intake.tsx handles clipboard, examples and language selection. Analysis.tsx renders source highlights, filters, brief sections, work groups and ranked questions. Editor.tsx uses the same evidence validator in a modal or inline. Replies.tsx retains the explicit comparison and application workflow.

Only accepted results that pass the shared draft schema and proof check enter the review. The server still returns one response per request. The interface reports validation, waiting for analysis, checking returned evidence and preparing the view. No extra provider requests, simulated percentages or generated confidence scores are involved. Project samples and the demo are local text. The readiness rubric and ranked question selector remain in shared.

CSS custom properties, native dialogs, disclosure controls, progress elements and reduced-motion media queries provide the interface without an additional animation or chart library. Desktop supports collapsing the source panel. Up to 800 pixels, sources stack above results and evidence opens in a dialog.
