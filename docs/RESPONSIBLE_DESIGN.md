# Responsible design

Use synthetic messages for demos. Before pasting, remove passwords, personal identifiers and sensitive business details. Confirm authorization before sending anyone's content to a provider. Use manual review when permission is uncertain. A quote supports the words only. Check actors, timeline, exclusions and implications before using the brief.

## Data paths

* The browser requests health metadata on load. Manual review sends no draft text. Data lives in the active tab by default. Undo is in memory. Explicit device save writes one versioned localStorage snapshot including messages, notes and pending comparisons. Anyone with access to the browser profile could read it. This is unencrypted. Clear removes the local draft and undo state and attempts to delete the saved copy. Deletion errors are surfaced. Clear cannot retract copied text or provider requests.
* Live analysis sends the request to the server and Google Gemini. Reply analysis sends prior sources and active decisions to Express for verification. Only the new reply and decision summaries go to the model. Private notes and checked state are excluded. Treat every finding and client-facing question as potentially shareable. Preview before copying. No automatic sending occurs.
* Gemini runs server-side without tools or implicit retries. Provider retention depends on account and region. Under Google's unpaid terms prompts and responses may be used for product improvement and reviewed by people. Never send personal, confidential or sensitive information. Paid terms cover API projects with active billing and also apply to unpaid use in certain regions. Under those terms Google does not use prompts and responses for product improvement but may log them for a limited period for safety and legal purposes. Check the [Gemini API terms](https://ai.google.dev/gemini-api/terms) for your project. No zero-retention guarantee has been verified.
* The server sets no-store on API responses. It has no database, draft cookies, analytics or body logging. A per-process IP limiter, Helmet, allowed-origin checks, strict parsing, abort signals and timeouts limit exposure. No arbitrary links are fetched. No client text enters an executable HTML context. The production smoke test checks synthetic content against local server logs. External reverse proxies, provider settings, distributed limits and access logs require deployment review.

## Accessibility and limits

Forms use labels, visible focus and native dialogs. Evidence has keyboard-searchable matches, source context and a mobile return action. Status labels include text and icons. No motion is required. Keyboard checks and an automated axe scan do not substitute for assistive-technology users. English heuristics can miss implied or contradictory scope and can overflag valid language. Resolve uncertain claims with the client. Never interpret this tool as an estimate, guarantee, or approval.

