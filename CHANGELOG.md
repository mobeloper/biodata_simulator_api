# Changelog

## Unreleased
- Added seeded adult spirometry with paired curves, lung function metrics and pre/post bronchodilator simulations for testing (#85).
- Web: Vercel Speed Insights on the production deployment only (anonymous Core Web Vitals, same origin, lazy-loaded, disclosed in the footer, opt out with `NEXT_PUBLIC_SPEED_INSIGHTS=off`); docs updated so the "no tracking" claims stay accurate
- Roadmap: 28 frontend issues (#106-#133, label `web`) for the live web app: 5 good first issues, features (ECG paper mode, compare, monitor dashboard, worker, viewers, exports), quality (axe, Playwright, visual regression, Lighthouse CI, PWA) and an i18n discussion
- Web app deployed at https://biodata-simulator.vercel.app (Vercel, root directory `web`); #92 closed as delivered, with follow-ups #104 (no third-party requests test) and #105 (optional API mode)
- Web app (`web/`): minimal static Next.js showcase that runs the engine in the browser (home with a live patient monitor, signal gallery and explorer with FHIR/HL7/API tabs, patients and cohorts, design system page), light clinical and dark patient-monitor themes, CI workflow; design system documented in `docs/design-system.md`
- Roadmap: 30 more issues in the existing milestones (FHIR read/search/transaction/profiles, API quality, realism and fairness, developer experience, reproducibility, release and quality automation) plus 3 discussion-only issues (#71-#103); backlog tables regenerated
- Contributing: rules for contributing with the better-oss Claude Code plugin (install, graded claim/plan/PR steps, ship-gate manifest in `docs/better-oss/ship-manifest.md`) and explicit pull request rules in CONTRIBUTING.md and the README
- CI: the informational FHIR terminology step now raises a warning annotation and job-summary note when it fails (it is `continue-on-error`, which previously hid failures behind a green check). First terminology result: wrong display names for 10 ICD-10-CM codes and 2 SNOMED codes (#27)
- Validation status (run on `main`): official FHIR Validator 0 errors on 27 resources/bundles; HAPI accepts 47/47 HL7 messages; 6/6 negative controls rejected
- Fix (found by the official FHIR validator): SpO2 Observations now carry LOINC 2708-6 (required by the `oxygensat` profile); signal Observation ids are namespaced `-sig-<name>` so `signals=bp|spo2` no longer collides with the vitals (bdl-7); validation samples no longer use `example.org`. Closes #22, #23, #24
- README: live CI and validation badges replace hand-written "not yet validated" claims; architecture shown as Mermaid diagrams (system overview, shared physiology, request sequence)
- Roadmap: 49 new issues in 4 milestones (v0.2-v1.0) with area/difficulty labels; `ROADMAP.md` backlog tables are generated from GitHub (`npm run sync:roadmap`). First external validation run: HAPI accepts all HL7 messages; the FHIR validator found 3 defects (#22, #23, #24)
- CI: external validation of generated output with the official HL7 FHIR Validator (pinned, SHA-256 verified) and HAPI for HL7 v2.5.1, plus negative controls (`validation/`, `.github/workflows/validate-standards.yml`, `npm run validate:standards`)
- Security: removed unused `mongoose`, `save`, `body-parser`; `express` 4.22.3; transitive `axios`/`form-data`/`follow-redirects` fixed by removing the dead Metriport dependency; `nodemon` 3.1.11 (dev). `npm audit`: 0 vulnerabilities (was 27: 3 critical, 7 high)
- Fix: clean installs failed because `@metriport/api` no longer exists on npm. The Metriport proxy now loads an optional SDK lazily (`npm install @metriport/api-sdk`); routes return 503 with instructions otherwise
- Seeded deterministic engine (`engine/`), age/sex reference vitals, condition profiles
- MCP server for AI agents (`npm run mcp`, stdio; optional `POST /mcp` with `MCP_HTTP=true`)
- `POST /v1/cohorts` (JSON, FHIR Bundle/NDJSON, HL7 batch); OpenAPI 3.1 spec at `/openapi.json` and Swagger UI at `/docs`
- Cohorts and CSV/NDJSON/JSONL/Parquet bulk export (`/v1/export/*`); JSONL `style=text|chat` for LLM/agent use; column schemas in `GET /v1/export`
- HL7 v2.5.1 ADT/ORU messages, MLLP listener and send script
- FHIR R4 output (`/fhir/$generate`, `/fhir/Patient`, `/fhir/metadata`)
- Signals API: ECG (12-lead, 7 rhythms), PPG, HRV, BP waveform, CGM, respiration, SpO2, accelerometer/steps, EEG; AFib and sleep-apnea profiles
- `GET /v1/patients`
- Metriport proxy routes now require `METRIPORT_API_KEY` (see `.env.sample`)
- License changed to AGPL-3.0-or-later
- Community files, CITATION.cff, llms.txt, docs
