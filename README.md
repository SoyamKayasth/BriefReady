# BriefReady

Review an English, Hindi, Marathi or Hinglish client message before quoting. Verify the words behind each decision, keep questions open and copy the brief, builder checklist and up to five questions. No account or database.

## Using the redesigned workspace

The homepage at `/` includes an interactive bakery example. It is an illustration and makes no analysis requests. **Analyse a Requirement** and **Open workspace** go to `/workspace`. **Try an Example** preloads sample text without submitting it.

* Select Light, Dark or System in the header. System follows device settings. A separate browser preference remembers explicit choices.
* Paste the client’s words, or choose a website, mobile app, e-commerce, UI/UX or software sample. Samples replace text only with your permission. They do not change the AI prompt. The local fixture engine recognises a limited set of test messages. All five samples work for manual review and can be submitted in live mode.
* Choose a review language. Ctrl+Enter or ⌘+Enter in the request field starts analysis when available. Manual review stays in your browser.
* Select a status count or bar segment to filter the findings. Select a quote to locate the original wording. You can hide the source on desktop. On narrow screens, evidence opens in a keyboard-accessible dialog.
* Open **Brief & checklist** to edit supported decisions inline, expand sections, copy sections and tick confirmed tasks. **Undo** and **Redo** work in this tab. Save explicitly to keep a snapshot on this device. Personal notes stay separate from client copies.
* **Questions** shows up to five ranked gaps. **Add answer** opens reply comparison with the question in context. Compare the old and new wording, review the summary and choose what to apply. Open proposals remain pending.
* The readiness breakdown uses the existing decision weights. The status distribution counts each finding once, including confirmed exclusions in their own category.

## Run locally

Tested with Node 22.22.2, npm 10.9.7 and Windows Chrome. Use Node 22.22+ in the 22 line. From the project root in PowerShell run

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:5173 and check http://127.0.0.1:3000/api/health. The root script runs both workspaces. To start them independently use `npm.cmd run dev -w server` and `npm.cmd run dev -w client` in separate terminals. Stop with Ctrl+C. Keep both master JSON files in the root. The server reads instructions from both.

* **Manual** is the default. Paste a redacted message, choose Review manually, select a phrase, click Add detail and check the meaning before saving. Use Missing for gaps. Choose Personal note to keep suggestions out of copies. Select Brief & checklist to check tasks or edit details. Add client reply supports manual comparison with an existing decision or a new one.
* **Synthetic demo** uses only prepared examples in development. Stop dev, run `$env:AI_MODE='fixture'` then `npm.cmd run dev`. Load example, analyse and follow [the demo](docs/SUBMISSION.md). Use `Remove-Item Env:AI_MODE` to return to file configuration. It cannot analyse arbitrary messages.
* **Live** uses the official `@google/genai` SDK on the server. Obtain a [Gemini API key](https://aistudio.google.com/apikey) for an authorized project. If the root `.env` is missing, copy `.env.example` there. Edit these lines locally and restart both workspaces.

```dotenv
AI_MODE=live
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.8-flash
```

Put the key after the equals sign. Keep both Gemini settings server-only and never use a VITE_ prefix for them. Health reports configuration only. An empty key leaves manual review available. With a key, use Load example and Analyse request, check the exact quotes and inspect Questions. Add a reply and apply individual choices. The model drafts questions, and verified decisions determine their order. Review [Google data handling](docs/RESPONSIBLE_DESIGN.md) before any client use. For an authorized synthetic test with the dev server running, execute `node tests/live.mjs` in another terminal. This test can incur API charges.

## Settings

| Variable | Default and purpose |
|---|---|
| PORT | 3000, Express and Vite proxy target |
| CLIENT_ORIGIN | Optional exact origin such as http://127.0.0.1:5173 for development. Set an explicit HTTPS origin for a separate frontend. |
| AI_MODE | manual, fixture or live |
| GEMINI_API_KEY | Empty, server only |
| GEMINI_MODEL | gemini-3.8-flash, server-only Gemini Flash model with structured JSON output |
| AI_TIMEOUT_MS | 20000 across both attempts |
| RATE_LIMIT_PER_MINUTE | 10 analysis requests per IP, in memory |
| VITE_API_BASE_URL | Empty for same origin. Public API origin without trailing slash for split deployment. Rebuild after changing. |

If PowerShell blocks npm.ps1, use npm.cmd. npm 10 hit an optional peer resolver fault, so keep .npmrc with the lockfile. Free ports 5173 and 3000 or set PORT and restart both. If AI controls stay disabled check health, mode and the server environment. For unverifiable responses review manually. For 429 wait and check quota. Copy denial opens selectable text. Storage failure leaves the active tab available.

## Verify and deploy

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run eval`, `npm run test:e2e`, `npm run build`, then `npm run smoke`. Browser checks use installed Chrome locally. CI uses Chromium via `npx playwright install --with-deps chromium` with CI=true. Keep 5327, 5328 and 5342 available. The evaluator rewrites docs/evaluation.json using synthetic fixtures.

Run `npm ci`, `npm run build` and `npm start` on a Node host with the full checkout, including tsx and dev dependencies. Visit http://127.0.0.1:3000 locally. Production start forces fixture mode off. Terminate TLS at a trusted proxy, preserve Host, restrict direct server access, disable body logging and caching, configure the allowed origin and check rate limits behind the proxy. Probe /api/health and verify a synthetic manual copy before enabling live access. Roll back by redeploying the previous tested checkout, lockfile and configuration. No public deployment was performed.

[Architecture](docs/ARCHITECTURE.md) · [Progress](docs/PROGRESS.md) · [Testing](docs/TESTING.md) · [Study](docs/FEEDBACK.md) · [Disclosures](docs/DISCLOSURES.md) · [Report](docs/FINAL_REPORT.md)



## BriefReady 2.0

The [v2 master](BriefReady_v2.0_Master_Prompt.json) extends the [original specification](BriefReady_Codex_Master_Prompt.json). Both share the same backend configuration and draft format.

1. Choose a review language or leave Auto selected. Gemini writes labels, questions, reasons and risk advice in the requested language. Quotes and confirmed values retain their original wording. The interface and local fallback guidance are in English.
2. Open **Readiness & risks** to inspect points, blockers and suggestions. A high score does not guarantee feasibility or client approval. Verify the linked source before acting.
3. Compare replies individually. **Clarify** leaves work pending. **Keep out of scope** omits the proposal and preserves prior decisions. An exclusion requires supporting client evidence.
4. Select **Export**, check the preview and choose PDF or Word. Files are generated locally and include the reviewed brief, applicable checklist and current questions. Private notes and internal advice stay out. Clear does not delete files already downloaded.

The normal test suite uses fixtures. With authorized credentials, `node --env-file=.env --import tsx tests/live-v2.mjs` runs additional synthetic multilingual checks and consumes Gemini quota.
