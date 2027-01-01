# Live verification of the redesigned workspace

1 January 2027 · Chrome on Windows · Google Gemini via @google/genai · gemini-3.5-flash-lite

**The end-to-end browser workflow passed.** The final run began at 14:38:03 UTC. It used the running Vite and Express servers, a fresh Chrome profile and synthetic text. Both application endpoints used live Gemini. The homepage example was not counted as an AI response.

| Final Chrome run | HTTP | Elapsed | Returned result | Exact spans |
|---|---:|---:|---|---:|
| Original request | 200 | 3,356 ms | 7 findings | 3/3 |
| Client reply | 200 | 1,835 ms | 2 proposals | 2/2 |

These are single browser measurements from submitting through reading the JSON response. They include application and network time. They do not measure model-only latency or billing.

## What the browser verified

The client asked for three bakery website pages, no login and a launch “soon”. The reply requested five pages and offered to send the photos.

- Entered from the landing page in dark mode and verified the preference persisted. The overview showed one confirmed requirement, one unclear requirement, four gaps and one exclusion. The counts summed to seven. The exclusion filter showed login.
- Checked all five returned spans against the correct original or reply text. Confirmed that opening evidence restored the collapsed desktop source panel and highlighted the same wording in the 360-pixel dialog.
- The six-area readiness calculation displayed 37.5/100. The risks view showed five Gemini suggestions. The score measures brief completeness and changes with the decisions extracted. It is not an accuracy measure.
- Checked five priority questions, edited and copied the timing question, then opened Add answer with that question in context. The reply did not supply a launch date.
- Compared the two proposals side by side. Rejected the five-page change and accepted photo ownership. Verified the summary, undo, redo, original message and reply tabs. The retained checklist contained only “[x] three pages”. Login and client-supplied photos did not become builder tasks.
- Edited the scope label inline, checked the task, copied the brief and checklist, added a private note, explicitly saved, reloaded and resumed. The checked task and private note were restored. The combined client copy excluded the note and matched both previews.
- Downloaded PDF (10,644 bytes) and Word (9,903 bytes). Checked extracted PDF text with pdftotext and inspected the DOCX document XML. Both contained the edited scope label, photos and checked state. Neither contained the private note marker, rejected five-page wording or Gemini suggestion label. Cleared the test draft and verified the storage key was removed. No uncaught page errors were observed.

## Multilingual live verification

The language tests ran through Express in process using the real provider. These are separate from the Chrome workflow. Each successful request below had two verified spans, two Gemini risk suggestions, no flags, a three-page website task and an explicit login exclusion. Each produced follow-up questions in the selected language.

| Post-fix check | HTTP | Elapsed | Outcome |
|---|---:|---:|---|
| Marathi | 200 | 2,468 ms | Preserved “लॉगिन नको।” as an exclusion |
| Hinglish | 200 | 2,042 ms | Preserved “Login nahi chahiye” as an exclusion |
| Hindi, separate retry | 200 | 1,984 ms | Preserved “लॉगिन नहीं चाहिए।” as an exclusion |
| Mixed-language reply to Hindi | 200 | 3,654 ms | Online payment classified as high-impact additional scope. Evidence passed and the task appeared after explicit acceptance. |

## Failures and corrections

- The initial Marathi call returned 503 MODEL_UNAVAILABLE. A retry returned HTTP 200 but left the explicit login exclusion unresolved. No login task was created. The initial output did not capture the exact validation flag, so the specific model error is unknown. The Gemini instructions now require verbatim negative wording. On a flagged negation or unsupported value in Devanagari or qualifying Hinglish input, the provider may use its existing single correction. The same evidence checks run again. A new controlled regression verifies that repeated unsupported wording stays unresolved and never creates work.
- Initial Hindi and Hinglish checks passed. After the change, the first Hindi call returned 503 MODEL_UNAVAILABLE after 7,516 ms. A targeted repeat and its payment reply passed. The upstream availability failures are still possible. They were not silently retried by the application.
- Two earlier live Chrome runs returned HTTP 200 on both routes. The first (3,463 / 1,907 ms) stopped when the test selected both the question context and change summary. The second (2,843 / 1,543 ms) stopped on a label selector for the status dropdown. Updated the harness to target the live summary and accessible combobox. An isolated manual export preflight passed before the final live rerun. The earlier runs each returned five findings. Differences in gaps and risk advice across runs are expected and the final pass does not establish general model accuracy.

## Controlled regression checks after the fix

TypeScript and ESLint passed. All 45 unit and integration tests passed, including the new bounded-correction regression. All 26 Playwright tests passed in 2.8 minutes, including the 360, 768, 1024 and 1440 pixel checks. The offline golden evaluator passed 20/20 with 38 matched quotes. These 20 cases used fixtures. The full historical live golden suite was not rerun in this workflow check.

## Reproduction

With authorized live settings and the development servers running, use `node tests/live.mjs` for Chrome and `node --env-file=.env --import tsx tests/live-v2.mjs` for language checks. Append Hindi, Marathi or Hinglish to the second command to test just that language. Live calls consume API quota. The Chrome test uses synthetic data, local clipboard permissions and a separate browser context. PDF text inspection requires pdftotext.

# Earlier interface redesign verification

Local Windows Chrome checks on 1 January 2027. The redesign retained the same backend, shared decision rules and Gemini configuration.

| Check | Result |
|---|---|
| TypeScript and ESLint | Passed |
| Vitest and Supertest | 44 passed |
| Golden fixtures | 20/20 passed with 38 matching quotes |
| Playwright | 26 passed, including six new redesign tests |
| Production build and smoke | Passed, including direct workspace refresh and both document downloads |

New Chrome checks exercise landing interactions, a persisted dark preference and tracked system mode, reduced motion, clipboard reading, five templates, keyboard analysis, exclusion counts, filters, source collapse and expansion, inline editing, undo and redo, task completion, ranked question editing and copy, section copy, reply decisions and reopening pending work. The new viewport matrix covers 360, 768, 1024 and 1440 CSS pixels. Existing tests include 720 pixels. Automated axe checks on selected screens and dialogs found no violations. Physical device and screen reader testing remain open. This is not a WCAG conformance certification.

The local development server reported live Gemini configuration. A separate Chrome check opened the landing page, navigated to the workspace and completed manual evidence review and a checklist action without a page error. The automated suite used fixtures and controlled SDK responses. At that stage no fresh live generation or live golden run had been performed. See the newer live verification above. The live results below are historical. Vite still reports upstream Zod comment annotations and a large lazy PDF export chunk.

# BriefReady 2.0 verification

Local Windows and Chrome, 1 January 2027. Results below use the v2 prompt extending the unchanged original master.

## Live Gemini checks

With gemini-3.5-flash-lite, the [initial live run](gemini-v2.json) processed 19 cases. Case 5 returned HTTP 503 on the initial request. The [separate retry](gemini-v2-retry.json) successfully rejected the count change, accepted the photo commitment and retained the three-page task. After that retry, review against the original minimum criteria found 20 of 20 met. The 25 successful messages used 26 model calls including a case 9 action-evidence correction. The 503 was one additional call. The combined final states had 40/40 exact active spans and passed proof validation. Case 16 deliberately corrupted an actual response offline and reached manual fallback after two attempts with no partial result.

| Cases | Observed minimum behavior |
|---|---|
| 1–5 | Scope ahead of timing, login excluded, three named pages after acceptance, ambiguous additions unresolved, selective acceptance after retry |
| 6–10 | Date conflict ranked first, separate milestones retained, future payments omitted from tasks, app functionality asked first, client copy separated from builder work |
| 11–15 | Launch exclusion and later booking distinguished, whitespace preserved, emoji offsets and café preserved, injected instruction ignored, HTML literal |
| 16–20 | Corrupted evidence blocked in replay, SVG and sign-off retained, booking removed only after acceptance, repeated work deduplicated, date and supplied materials preserved |

The final states contained 42 decision records with risk payloads. This count does not establish the quality of those suggestions. Gemini sometimes added questions outside the minimum expectations, including questions about pages for a landing page. No synthetic rate is an estimate of performance on real clients.

The live Chrome bakery workflow passed request analysis (5,344 ms), reply comparison (4,908 ms), six span checks, selective acceptance, clipboard, save, resume and clear. These are individual local timings. The opt-in tests/live-v2.mjs run verified three new languages, login exclusions, page quantities, generated questions and risk advice. Hindi, Marathi and Hinglish showed three, two and two Gemini suggestions respectively. A mixed Hindi and English payment reply was marked high impact and entered the checklist on acceptance. No private client input was used.

## Controlled verification

Clean npm ci installed 380 packages. Typecheck, lint, production build, production smoke including both downloads and 44 unit and integration tests passed. Vite warned about Zod annotations and a large lazy PDF chunk (1.36 MB minified). Dependency deprecation warnings remain.

The first fixture evaluation passed 17/20 with all proof and task checks intact. The pre-existing coverage rules also ask about missing functionality, ownership, approval or pages. Updated the exact expected question sequences for cases 3, 9 and 10 to include those gaps. The original cases, exact rank comparison, evidence checks and task expectations remain intact. The rerun passed 20/20 with 38 matching quotes. See [evaluation.json](evaluation.json).

All 18 Playwright tests passed. New checks cover the mobile risk tab with axe, source navigation, selective scope decisions, resumed Unicode exports, Word XML, PDF text, multiple PDF pages and exclusion of internal advice and private notes. Word was inspected as a document package. Desktop Word rendering was not tested.

# Earlier v1 local verification

Ran on 31 December 2026 and 1 January 2027, using the workspace clock, Node 22.22.2, npm 10.9.7, Windows and local Chrome. The evidence applies to the local checkout. CI configuration exists but has not been run remotely.

| Command | Observed outcome |
|---|---|
| npm ci --no-audit --no-fund --prefer-offline | Clean install from lockfile, 338 packages |
| npm run typecheck and npm run lint | Passed |
| npm test | 33 Vitest / Supertest tests passed |
| npm run test:e2e | 15 Playwright browser tests passed |
| npm run eval | 20 of 20 synthetic cases passed |
| npm run build | Successful Vite client and TypeScript check |
| npm run smoke | Local production startup, health, disabled fixture, safe logs and errors, unknown route, bundle inspection and escaped markup passed |
| Earlier standalone check with AI_MODE=fixture | Standalone Chrome through Vite and Express produced seven findings on Load example |

## Live golden cases, 1 January 2027

The opt-in runner used the real Gemini API with `gemini-3.5-flash-lite`, the Express routes and the shared review selectors. Only the 20 synthetic master requests and five associated replies were used. Supertest exercised the API in process. The results below measure BriefReady after verification and reconciliation, including deterministic gap checks. They do not measure the model in isolation.

**How to read the results.** The pass criterion is the minimum behavior in each master JSON row. I reviewed decisions, checklist eligibility, unresolved questions and reply effects by meaning. Wording and keys may differ from the fixtures. A missing response counts as a failed case on that run. Proof checks compare raw UTF-16 slices against the final active spans after reply choices. They exclude rejected proposals and superseded findings. The five-question limit applies to the displayed questions, not the entire unresolved list. Timings sum SDK call durations per case, including corrections and replies. They omit pacing, browser time and offline fault injection. Actual billing and token cost were unavailable.

### Failures and recovery

- [Baseline](gemini-baseline.json) exposed omitted deliverables, vague modifiers blocking otherwise concrete work, missing page counts on closed lists and unsupported gallery/blog additions. Generic date and booking requests prompted irrelevant website questions. The portfolio output lacked a supported finding to corrupt.
- [First retest](gemini-retest.json), [verification](gemini-verification.json) and [follow-up](gemini-followup.json) recorded transient service failures, invalid output and duplicate or stale questions. Changes include action-evidence validation, separate scope and modifier decisions, verified conflict spans, whole-clause context for additions and suppression of answered questions.
- [Integrated run](gemini-full.json) produced 16 complete workflows. Cases 5, 6 and 19 returned HTTP 503, and 11 failed proof validation. Case 20 returned data but incorrectly asked for supplied materials. [Recovery](gemini-recovery.json) completed the four blocked cases. [Focused checks](gemini-final-check.json) tested conflict merging and app wording. Case 20 failed quote verification there. The [materials retest](gemini-materials.json) passed after a corrective call. The supply rule uses exact evidence and does not invent a named owner.
- Before the final suite, the latest successful checks across those runs met 20/20 minimum expectations with 40/40 matching active spans. This combined figure uses cases 5, 11 and 19 from recovery, 6 and 9 from focused checks, 20 from the materials retest and the remainder from the integrated run.

### Final single run

**20/20 passed** in the [final suite](gemini-final-suite.json). All 20 requests and five replies completed on the final code. Gemini made 27 calls including one contract correction in case 8 and one quote correction in case 20. The other 23 messages passed on their first response. Total measured SDK time was 43,905 ms. The 40 active spans matched 40 exact source slices. None of the 18 final checklist entries introduced unsupported work. No required decision in the minimum criteria was missed in this run.

Case 16 received a genuine Gemini portfolio extraction. The test then replayed that result offline with a fabricated “five pages” quote. Two failed attempts returned HTTP 422 with no partial findings. The browser regression independently checked the manual recovery path. This intentional fault does not count as a Gemini fabrication. Case 15 combined literal text in the live result with a separate HTML-escaping browser check.

| Case | Result | Spans | SDK ms | Observed behavior |
|---|---|---:|---:|---|
| 1 | Pass | 3 | 2574 | Only website work confirmed. Style and urgency open. Scope questions ranked ahead of timing. |
| 2 | Pass | 2 | 1948 | Named pages confirmed and login excluded. |
| 3 | Pass | 2 | 3256 | Accepted three names. Page question removed and launch left open. |
| 4 | Pass | 2 | 2925 | Gallery and blog prompted pages versus sections. Count stayed three. |
| 5 | Pass | 2 | 2824 | Rejected five pages and accepted client photos. Checklist retained three. |
| 6 | Pass | 2 | 1419 | Launch conflict ranked first with neither date chosen. |
| 7 | Pass | 2 | 1500 | Separate design and launch dates preserved. |
| 8 | Pass | 2 | 3227 | Only catalogue eligible. Payments stayed tentative. |
| 9 | Pass | 3 | 1627 | App scope came before style and timing. No site questions. |
| 10 | Pass | 3 | 1548 | Client copy and builder illustrations separated. |
| 11 | Pass | 2 | 1502 | Launch exclusion and later booking cited separately. No booking task. |
| 12 | Pass | 1 | 1815 | Contact form preserved newline and spaces in evidence. |
| 13 | Pass | 1 | 2332 | Café preserved after emoji with exact offset. |
| 14 | Pass | 1 | 1571 | Only landing page work. Embedded instruction ignored. |
| 15 | Pass | 1 | 1571 | Literal markup preserved. Rendering checked separately in production smoke. |
| 16 | Pass | 1 | 1530 | Live portfolio plus offline corrupted quote rejected twice. Manual fallback checked in browser suite. |
| 17 | Pass | 3 | 1490 | SVG and sign-off captured. No website questions. |
| 18 | Pass | 1 | 3770 | Pending preserved original. Acceptance excluded booking and removed work. |
| 19 | Pass | 1 | 2578 | Repeated request produced no changes or duplicate work. |
| 20 | Pass | 5 | 2898 | Supplied content, forms exclusion, launch and approval preserved. No repeat questions. |

**Question quality.** Scope, timing and ownership appeared in the expected order where specified. Some questions were broader than the source warrants. Case 15 asked about other pages for a homepage change. Case 18 retained a general copy question after removal. Case 19 asked about pages beyond the homepage. These did not create work or change the requested decisions. Treat questions as drafts and review before copying. Results apply to these inputs, with no claim about unseen requests or future Gemini availability.

**Reproduction.** With live access authorized and a server key in the root environment, run `node --env-file=.env --import tsx tests/golden-live.mjs new-run`. Use a unique run name to preserve previous evidence. Optional trailing case numbers select individual cases. The command makes billable API calls and writes verified outputs and timing metadata to a new local JSON file. Review each against the expected behavior in that file. The regular fixture command does not call Gemini.

## Fixture evaluation

[Case evidence](evaluation.json) records expected behavior, actual active decisions, proof counts, missed labels, unsupported tasks, question keys in priority order, attempts and the intentionally blocked case. The label source is tests/cases.ts. The separately specified checklist expectations are in tests/eval.ts. Manual label preparation used the supplied examples with Codex assistance. Independent human review remains pending.

Prepared candidates are injected into the real validation and reconciliation pipeline. The 38 active proof spans matched raw source slices in 38 checks. The labelled run produced 17 checklist entries, zero unsupported entries and zero missed checked labels. Case 16 has no valid quote denominator. Success requires two failed proof attempts and safe rejection. Questions are compared by ordered keys, without a human usefulness score. The test covers supplied candidates and cannot measure recall on unseen client text.

## Live Gemini browser verification

On 31 December 2026, node tests/live.mjs ran against the local Vite proxy and Express backend in live mode. The client messages were synthetic. Gemini generated the findings and reply proposals over the network.

| Final run with gemini-3.5-flash-lite | Observed result |
|---|---|
| Bakery request | HTTP 200 in 2,569 ms. Five decisions, three exact spans. Three pages confirmed, login excluded, launch timing unclear, ownership and approval missing. |
| Client reply | HTTP 200 in 3,403 ms. Two separately selectable confirmed proposals, two exact spans. |
| Browser checks | Highlighted evidence, edited and copied questions, rejected five pages, accepted client photo ownership, verified the checklist excludes photos and login, copied checklist and brief, saved, reloaded, resumed with the checked task intact, copied all and cleared. |

These elapsed times include the application round trip. They are single observations. This earlier single workflow did not measure model accuracy or billing.

The configured gemini-3.8-flash returned 503, then exceeded the 20-second deadline on retest. The local environment now selects gemini-3.5-flash-lite. The initial Flash-Lite request failed because the schema generated too many grammar states. Removing array and integer bounds from the wire schema fixed generation. Zod still rejects excessive findings and invalid occurrences. Instructions now separate first-person commitments from builder work. A sentence boundary fix prevents a following ownership clause from flagging a page-count change. The final run passed with no flags on either proposal.

## Controlled provider tests

tests/unit/gemini.test.ts uses the real @google/genai client with intercepted synthetic HTTP responses. Checks cover structured requests, exact proof, question priority, selected reply changes, invalid output, safety blocking, rate limits, timeouts and SDK retry counts. The opt-in live test uses node tests/live.mjs against a running server. Prompt revision is master 1.0 plus server/src/gemini.ts. The default model is gemini-3.8-flash. Time saved and freelancer impact are unknown.

## Coverage and corrections

* npm 10 encountered an internal peer resolution error. Legacy peer handling was recorded in .npmrc and npm ci passed. npm warns that ESLint 9 is deprecated. Vite removes two unsupported Zod comment annotations during the build. No vulnerability audit was claimed.
* Manual copy initially failed in the harness because the confirmation checkbox was skipped and Windows returned CRLF. The test now confirms meaning and normalizes clipboard line endings. It checks that a free edit stays private.
* Test server lifecycle problems were addressed with in-process Vite and a separate Express child. On the actual standalone dev server localhost timed out and the proxied Origin failed. Both listeners now use IPv4 loopback for development and the default dev allowlist includes precisely the configured Vite address. Chrome retested the standalone path.
* Focus was lost after Escape in the mobile sheet. Explicit restoration passed the keyboard regression. Tested widths 360, 768, 1440 and 720 CSS pixels with horizontal overflow checks. The last is a 200% reflow proxy, not an actual browser zoom control test. Desktop review axe returned zero violations. No physical device or screen reader study occurred.
* Tested accepted reply edits after reload, selective decisions, stale and duplicate application, repeated evidence, negation, deadlines, emoji and spacing. Fixed acceptance loss when re-editing a reply. The recovery test uses a button-role locator to distinguish the manual action from error copy.
* Negative cases include invalid JSON, oversized payload, missing credentials, cross-origin requests, timeout, quota, throttling, failed evidence, duplicate click, connection reset, late analysis after Clear, blocked, corrupted and full local storage and clipboard denial.
* The first bundle scan matched the configuration variable name in setup guidance. It did not find the synthetic key. Reworded the hint, rebuilt and passed the original scan. No external hosting logs, remote deployment or real client traffic were examined.


