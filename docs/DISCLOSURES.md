# Disclosures

The requester confirmed the official build window. The initial workspace contained BriefReady_Codex_Master_Prompt.json and no application or Git metadata. The supplied specification, its system instructions and 20 synthetic cases are the source of the implementation and fixtures. No prior application, third-party template, private client dataset or trained custom model was imported.

Codex generated the project code, styling, original document illustration, tests, expanded labels and handoff documents, and ran the local checks. The user supplied the specification and authorized development. Human review of code, fixture labels, submissions and security is pending. No participant contributions were inferred from planned roles.

The live adapter targets Google Gemini through the official @google/genai SDK. See the [Flash model](https://ai.google.dev/gemini-api/docs/models/gemini-3.8-flash), [structured output guide](https://ai.google.dev/gemini-api/docs/structured-output) and [Gemini API terms](https://ai.google.dev/gemini-api/terms). An authorized live browser test with synthetic messages succeeded on gemini-3.5-flash-lite after availability problems on gemini-3.8-flash. No comprehensive model comparison was performed. Results labelled synthetic use pre-authored candidates. No client data was required.

The lockfile records exact packages and licenses. React, React DOM, Vite, Express, Helmet, express-rate-limit, Zod, tsx and Vitest use MIT. Lucide React uses ISC with upstream icon notices. Google Gen AI JS, TypeScript and Playwright use Apache-2.0. The axe Playwright integration uses MPL-2.0. Preserve package notices on redistribution. No project license or publication rights have been assigned here.



Version 2 adds pdfmake and docx for local file generation. Noto Sans Devanagari regular and bold are packaged via @expo-google-fonts/noto-sans-devanagari. See client/public/OFL-NotoSansDevanagari.txt for the SIL Open Font License. Browser tests use fflate to inspect Word documents. The readiness weights and impact rules are product heuristics. No empirical accuracy or project delivery guarantee is implied.

The redesigned web interface uses locally packaged Inter Variable from @fontsource-variable/inter. See client/public/OFL-Inter.txt. The interactive homepage demonstration and sample messages are illustrative. No client data or measured usage statistics are included.
