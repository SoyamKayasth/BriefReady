# BriefReady

Review an English client message before quoting. Verify the words behind each decision, keep questions open and copy the brief, builder checklist and up to five questions. No account or database.

## Run locally

Tested with Node 22.22.2, npm 10.9.7 and Windows Chrome. Use Node 22.22+ in the 22 line. From the project root in PowerShell run

```powershell
npm.cmd ci
npm.cmd run dev
```

Open http://127.0.0.1:5173 and check http://127.0.0.1:3000/api/health. The root script runs both workspaces. To start them independently use `npm.cmd run dev -w server` and `npm.cmd run dev -w client` in separate terminals. Stop with Ctrl+C. Keep the master JSON in the root because the server reads the prompt from it. No Git repository was supplied.

* **Manual** is the default. Paste a redacted message, choose Review manually, select a phrase, click Add detail and check the meaning before saving. Use Missing for gaps. Choose Personal note to keep suggestions out of copies. Select Brief & checklist to check tasks or edit details. Add client reply supports manual comparison with an existing decision or a new one.
* **Synthetic demo** uses only prepared examples in development. Stop dev, run `$env:AI_MODE='fixture'` then `npm.cmd run dev`. Load example, analyse and follow [the demo](docs/SUBMISSION.md). Use `Remove-Item Env:AI_MODE` to return to file configuration. It cannot analyse arbitrary messages.
* **Live** requires an authorized OpenAI account with API access and may cost money. Copy .env.example to .env if no local file exists. Set AI_MODE=live and OPENAI_API_KEY in that file. Restart dev. Health should report live and available. This indicates configuration only. Start with a synthetic example, then check each quote. Never commit keys. Read [data handling](docs/RESPONSIBLE_DESIGN.md) before client use.

## Settings

| Variable | Default and purpose |
|---|---|
| PORT | 3000, Express and Vite proxy target |
| CLIENT_ORIGIN | Optional exact origin such as http://127.0.0.1:5173 for development. Set an explicit HTTPS origin for a separate frontend. |
| AI_MODE | manual, fixture or live |
| OPENAI_API_KEY | Empty, server only |
| AI_MODEL | gpt-5.4-mini, configurable structured Responses model |
| AI_TIMEOUT_MS | 20000 across both attempts |
| RATE_LIMIT_PER_MINUTE | 10 analysis requests per IP, in memory |
| VITE_API_BASE_URL | Empty for same origin. Public API origin without trailing slash for split deployment. Rebuild after changing. |

If PowerShell blocks npm.ps1, use npm.cmd. npm 10 hit an optional peer resolver fault, so keep .npmrc with the lockfile. Free ports 5173 and 3000 or set PORT and restart both. If AI controls stay disabled check health, mode and the server environment. For unverifiable responses review manually. For 429 wait and check quota. Copy denial opens selectable text. Storage failure leaves the active tab available.

## Verify and deploy

Run `npm run typecheck`, `npm run lint`, `npm test`, `npm run eval`, `npm run test:e2e`, `npm run build`, then `npm run smoke`. Browser checks use installed Chrome locally. CI uses Chromium via `npx playwright install --with-deps chromium` with CI=true. Keep 5327, 5328 and 5342 available. The evaluator rewrites docs/evaluation.json using synthetic fixtures.

Run `npm ci`, `npm run build` and `npm start` on a Node host with the full checkout, including tsx and dev dependencies. Visit http://127.0.0.1:3000 locally. Production start forces fixture mode off. Terminate TLS at a trusted proxy, preserve Host, restrict direct server access, disable body logging and caching, configure the allowed origin and check rate limits behind the proxy. Probe /api/health and verify a synthetic manual copy before enabling live access. Roll back by redeploying the previous tested checkout, lockfile and configuration. No public deployment was performed.

[Architecture](docs/ARCHITECTURE.md) · [Progress](docs/PROGRESS.md) · [Testing](docs/TESTING.md) · [Study](docs/FEEDBACK.md) · [Disclosures](docs/DISCLOSURES.md) · [Report](docs/FINAL_REPORT.md)


