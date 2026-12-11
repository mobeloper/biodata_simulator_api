# Roadmap

Status as of this release (**alpha**). ✅ done and unit-tested · ⚠️ done, needs external validation · 🗓 planned.

| Area | Status | Notes |
|---|---|---|
| Foundation: CI, Dockerfile, `/healthz`, input validation on new endpoints, audited dependencies | ✅ / ⚠️ | CI green on `main` (tests, audit, OpenAPI freshness; no lint yet); Dockerfile never build-verified; legacy controllers still have the old error handling and dead commented code |
| Realistic engine: seeded patients, 10 condition profiles plus healthy, 11 biosignals, shared physiology | ✅ | Reference ranges and waveform shapes are simplified and not clinician-reviewed |
| FHIR R4 output (Patient, Condition, Observation, Bundle, NDJSON, CapabilityStatement) | ⚠️ | Official HL7 FHIR Validator wired into CI (`validate-standards.yml`, with negative controls); **first run pending**. Next: fix whatever it finds; Encounter, MedicationStatement, DiagnosticReport, Device; bulk `$export`; standard codes for waveforms |
| HL7 v2.5.1 (ADT, ORU, batch, MLLP) | ⚠️ | HAPI parse/validation wired into CI (with negative controls); **first run pending**. Known risk: OBX type `NA` waveforms carry many components, which HAPI may flag. Next: ORM and more ADT events; a formal conformance profile |
| Cohorts (`POST /v1/cohorts`) and bulk export (CSV, NDJSON, JSONL, Parquet) | ✅ | JSONL has LLM `text` and `chat` styles |
| OpenAPI 3.1 and Swagger UI | ✅ | Spec generated from the code; a test fails if a route is undocumented |
| MCP server for AI agents | ✅ | Tested with the SDK client only, not with specific desktop clients |
| Scenarios, live streaming (SSE/WebSocket), fault injection | 🗓 | |
| More conditions, labs, medications; longitudinal timelines | 🗓 | See the open `good first issue`s |
| Multi-channel EEG, gyroscope/GPS, temperature, ECG morphology for conditions | 🗓 | |
| Trust: clinician review, fidelity report, hardening guide (auth, TLS, audit log), SBOM | 🗓 | `npm audit` is clean and enforced in CI for production dependencies |
| Distribution: published Docker image, npm package, generated client libraries | 🗓 | |

Track progress in GitHub issues and Projects. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).
