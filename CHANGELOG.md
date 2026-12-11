# Changelog

## Unreleased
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
