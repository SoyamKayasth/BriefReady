# Local verification

Ran on 31 December 2026, using the workspace clock, Node 22.22.2, npm 10.9.7, Windows and local Chrome. The evidence applies to the local checkout. CI configuration exists but has not been run remotely.

| Command | Observed outcome |
|---|---|
| npm ci --no-audit --no-fund --prefer-offline | Clean install from lockfile, 338 packages |
| npm run typecheck and npm run lint | Passed |
| npm test | 21 Vitest / Supertest tests passed |
| npm run test:e2e | 15 Playwright browser tests passed |
| npm run eval | 20 of 20 synthetic cases passed |
| npm run build | Successful Vite client and TypeScript check |
| npm run smoke | Local production startup, health, disabled fixture, safe logs and errors, unknown route, bundle inspection and escaped markup passed |
| Earlier standalone check with AI_MODE=fixture | Standalone Chrome through Vite and Express produced seven findings on Load example |

## Evaluation

[Case evidence](evaluation.json) records expected behavior, actual active decisions, proof counts, missed labels, unsupported tasks, question keys in priority order, attempts and the intentionally blocked case. The label source is tests/cases.ts. The separately specified checklist expectations are in tests/eval.ts. Manual label preparation used the supplied examples with Codex assistance. Independent human review remains pending.

Prepared candidates are injected into the real validation and reconciliation pipeline. The 38 active proof spans matched raw source slices in 38 checks. The labelled run produced 17 checklist entries, zero unsupported entries and zero missed checked labels. Case 16 has no valid quote denominator. Success requires two failed proof attempts and safe rejection. Questions are compared by ordered keys, without a human usefulness score. The test covers supplied candidates and cannot measure recall on unseen client text.

Live Gemini results are N/A. No Gemini key was available. tests/unit/gemini.test.ts uses the real @google/genai client with intercepted synthetic HTTP responses. Checks cover structured requests, exact proof, question priority, selected reply changes, invalid output, safety blocking, rate limits, timeouts and SDK retry counts. The opt-in live test uses node tests/live.mjs against a running server. Prompt revision is master 1.0 plus server/src/gemini.ts. The default model is gemini-3.8-flash. Time saved and freelancer impact are unknown.

## Coverage and corrections

* npm 10 encountered an internal peer resolution error. Legacy peer handling was recorded in .npmrc and npm ci passed. npm warns that ESLint 9 is deprecated. Vite removes two unsupported Zod comment annotations during the build. No vulnerability audit was claimed.
* Manual copy initially failed in the harness because the confirmation checkbox was skipped and Windows returned CRLF. The test now confirms meaning and normalizes clipboard line endings. It checks that a free edit stays private.
* Test server lifecycle problems were addressed with in-process Vite and a separate Express child. On the actual standalone dev server localhost timed out and the proxied Origin failed. Both listeners now use IPv4 loopback for development and the default dev allowlist includes precisely the configured Vite address. Chrome retested the standalone path.
* Focus was lost after Escape in the mobile sheet. Explicit restoration passed the keyboard regression. Tested widths 360, 768, 1440 and 720 CSS pixels with horizontal overflow checks. The last is a 200% reflow proxy, not an actual browser zoom control test. Desktop review axe returned zero violations. No physical device or screen reader study occurred.
* Tested accepted reply edits after reload, selective decisions, stale and duplicate application, repeated evidence, negation, deadlines, emoji and spacing. Fixed acceptance loss when re-editing a reply. The recovery test uses a button-role locator to distinguish the manual action from error copy.
* Negative cases include invalid JSON, oversized payload, missing credentials, cross-origin requests, timeout, quota, throttling, failed evidence, duplicate click, connection reset, late analysis after Clear, blocked, corrupted and full local storage and clipboard denial.
* The first bundle scan matched the configuration variable name in setup guidance. It did not find the synthetic key. Reworded the hint, rebuilt and passed the original scan. No external hosting logs, remote deployment or real client traffic were examined.


