# Biodata Simulator API — open-source synthetic healthcare data generator

[![License: AGPL v3](https://img.shields.io/badge/License-AGPL_v3-blue.svg)](LICENSE)
![Status](https://img.shields.io/badge/status-alpha-orange)
![PRs welcome](https://img.shields.io/badge/PRs-welcome-brightgreen)
![Node](https://img.shields.io/badge/node-%E2%89%A520-339933)
![Synthetic data](https://img.shields.io/badge/data-100%25%20synthetic-informational)
[![CI](https://github.com/mobeloper/biodata_simulator_api/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/mobeloper/biodata_simulator_api/actions/workflows/ci.yml)
[![FHIR + HL7 validation](https://github.com/mobeloper/biodata_simulator_api/actions/workflows/validate-standards.yml/badge.svg?branch=main)](https://github.com/mobeloper/biodata_simulator_api/actions/workflows/validate-standards.yml)
![FHIR R4](https://img.shields.io/badge/FHIR-R4-orange)
![HL7 v2](https://img.shields.io/badge/HL7%20v2-2.5.1-orange)
![OpenAPI](https://img.shields.io/badge/OpenAPI-3.1-6BA539)
![MCP](https://img.shields.io/badge/MCP-server-8A2BE2)
[![GitHub stars](https://img.shields.io/github/stars/mobeloper/biodata_simulator_api?style=social)](https://github.com/mobeloper/biodata_simulator_api)

**Self-hosted REST API that generates realistic, reproducible, synthetic patients and biosignals — for any age, either sex, healthy or sick — with no real humans and no PHI.**

Use it to train and test healthcare AI models, AI agents and workflows; to test and validate apps, medical devices and EHR integrations; and to speed up compliance and time-to-market.

> **Status: alpha.** The generators (patients, 11 biosignals, cohorts), FHIR R4 and HL7 v2.5.1 output, bulk export, OpenAPI docs and an MCP server all work and are covered by unit tests. What is **not** done: FHIR/HL7 output has not been run through the official validators, clinical reference ranges have not been reviewed by clinicians, and the Docker image has not been build-verified or published. See the status table and [ROADMAP.md](ROADMAP.md).

## Why synthetic data?
- **No PHI, no consent, no data-sharing agreements** — every record is generated from parametric clinical models and flagged `synthetic: true`.
- **Reproducible** — pass a `seed`; the same seed and parameters always return identical output.
- **Clinically grounded** — age/sex-specific reference ranges plus condition profiles (not uniform random numbers).
- **Self-hostable** — run it on your own infrastructure, air-gapped if needed.

## Features
**Legend:** ✅ working and unit-tested · ⚠️ working, but not yet externally validated · 🗓 planned

| Capability | Status |
|---|---|
| Deterministic seeds (same seed + parameters = identical output) | ✅ |
| Patients: age/sex-specific vitals and labs (HR, RR, BP, SpO2, temperature, glucose, HbA1c) | ✅ |
| 10 condition profiles plus healthy, with severity (hypertension, type 1/2 diabetes, COPD, asthma, heart failure, AFib, sleep apnea, fever, sepsis) | ✅ |
| Biosignals: ECG (single and 12-lead; sinus, bradycardia, tachycardia, AFib, VT, PVC, PAC), PPG, HRV, BP waveform, respiration, SpO2, CGM, accelerometer, steps, EEG bands. Ground-truth labels and noise/dropout options | ✅ |
| Shared physiology: ECG/PPG/HRV/BP use the same beat times; respiration and SpO2 share apnea events; a patient's condition drives their signals | ✅ |
| Cohorts: `POST /v1/cohorts` (up to 50,000 patients) as JSON with summary statistics, FHIR Bundle/NDJSON or HL7 batch | ✅ |
| Bulk export: CSV, NDJSON, JSONL, Parquet for patients or any signal (tidy rows with label columns); JSONL `text`/`chat` styles for LLM use | ✅ |
| FHIR R4: Patient, Condition (SNOMED + ICD-10-CM), vitals/labs (LOINC, UCUM), waveforms as SampledData, Bundle, NDJSON, CapabilityStatement | ⚠️ checked by the official validator in CI (live badge above); its first run found 3 defects ([#22](https://github.com/mobeloper/biodata_simulator_api/issues/22), [#23](https://github.com/mobeloper/biodata_simulator_api/issues/23), [#24](https://github.com/mobeloper/biodata_simulator_api/issues/24)), now fixed in code, awaiting the next green run |
| HL7 v2.5.1: ADT (A01/A03/A04/A08), ORU^R01 (vitals, labs, waveforms as NA), batch files, MLLP listener and sender | ✅ parses and validates with HAPI in CI (no formal conformance profile yet) |
| OpenAPI 3.1 spec (`/openapi.json`) and Swagger UI (`/docs`, offline), generated from the code | ✅ |
| MCP server for AI agents (stdio, optional Streamable HTTP): 7 tools, 3 resources, 1 prompt | ✅ |
| CI (tests on Node 20/22, `npm audit` and OpenAPI-freshness checks) | ✅ green on `main` (no lint step yet) |
| Dockerfile and docker-compose | ⚠️ written, never build-verified; no published image |
| External validation in CI: official HL7 FHIR Validator (R4) and HAPI (HL7 v2.5.1), with negative controls | ✅ running on every push (live badge above). HL7: 47/47 messages pass. FHIR: first run found 3 defects, fixed in code, see [#25](https://github.com/mobeloper/biodata_simulator_api/issues/25) |
| Extra FHIR resources (Encounter, MedicationStatement, DiagnosticReport, Device), bulk `$export` | 🗓 |
| HL7 v2 orders/results flows (ORM), more ADT events | 🗓 |
| More conditions, labs and medications (obesity, CKD, anemia, lipids); longitudinal timelines | 🗓 |
| Multi-channel EEG, gyroscope/GPS, temperature; ECG morphology for conditions (ST changes, blocks) | 🗓 |
| Scenarios, live streaming (SSE/WebSocket), fault injection | 🗓 |
| Clinician review and a fidelity report against published statistics | 🗓 |
| Published Docker image; client libraries generated from the OpenAPI spec | 🗓 |

## Architecture
```
request ──► routes ──► controllers ──► engine/  (seeded rng → reference ranges → condition shifts → signals, cohorts)
                                          ├──► formatters/fhir     FHIR R4 Bundles, NDJSON
                                          ├──► formatters/hl7v2    ADT / ORU messages, batches, MLLP
                                          └──► formatters/export   CSV / NDJSON / JSONL / Parquet
MCP clients ──► mcp/ ─────────────────────► engine/ + formatters/   (calls them directly, no HTTP hop)
```

## How it compares
| | Biodata Simulator | Synthea | Real datasets (e.g. MIMIC) |
|---|---|---|---|
| Real patients involved | No | No | Yes (de-identified) |
| Access requirements | None | None | Credentialing / DUA |
| Focus | Biosignals + vitals API, seeded | Longitudinal EHR records | Real clinical records |
| Self-hosted REST API | Yes | Mostly a generator/CLI | No |

## Quickstart
```bash
git clone https://github.com/mobeloper/biodata_simulator_api.git
cd biodata_simulator_api
npm install
cp .env.sample .env
npm start            # http://localhost:8080
npm test
```

Or with Docker: `docker compose up --build` (health check at `/healthz`). Use `npm run dev` for auto-reload.

```bash
curl "http://localhost:8080/v1/patients?seed=1&age=60&sex=female&condition=type2_diabetes&severity=moderate"
```
```json
{
  "id": "synthetic-632733531",
  "synthetic": true,
  "demographics": { "age": 60, "sex": "female" },
  "conditions": [{ "code": "type2_diabetes", "icd10": "E11.9", "snomed": "44054006", "severity": "moderate" }],
  "vitals": {
    "heartRate": { "value": 78.8, "unit": "bpm", "loinc": "8867-4" },
    "systolic":  { "value": 141.1, "unit": "mmHg", "loinc": "8480-6" },
    "hba1c":     { "value": 7.5, "unit": "%", "loinc": "4548-4" }
  }
}
```
Query parameters: `seed`, `age` (0–120), `sex` (`female|male`), `condition`, `severity` (`mild|moderate|severe`). Conditions today: healthy, hypertension, type1/type2 diabetes, COPD, asthma, heart failure, fever, sepsis.

Signals: `GET /v1/signals/{ecg,ecg12,ppg,hrv,bp,cgm,resp,spo2,accel,steps,eeg}` (BP: `sbp`, `dbp`; accel: `activity=rest|walk|run|mixed`; steps: `days`, `activityLevel`; EEG: `state=awake_eyes_open|awake_eyes_closed|drowsy|n1|n2|n3|rem|seizure_3hz`; CGM: `condition=healthy|prediabetes|type1_diabetes|type2_diabetes`, `days`, `intervalMin`; resp/spo2: `rr`, `apneaIndex`, `baseline`). Pass `age/sex/condition` (e.g. `afib`, `sleep_apnea`) to derive rhythm, apnea and baselines from a generated patient. Rhythm example: `GET /v1/signals/{ecg,ppg,hrv}?seed=1&durationSec=10&rhythm=sinus` (rhythm: `sinus|bradycardia|tachycardia|afib|vtach|pvc|pac`; optional `hr`, `fs`, `noise`, `ectopicRate`). ECG, PPG and HRV with the same seed/hr/rhythm share identical beat times. ECG returns `samples` (mV) plus ground-truth `labels.rPeaks`; pass `age/sex/condition` instead of `hr` to derive heart rate from a generated patient.

Legacy endpoints remain available: `/health/mock/v1`, and the optional Metriport proxy routes (`/health/activity|sleep`, `/auth/*`), which need `METRIPORT_API_KEY` **and** `npm install @metriport/api-sdk` (not installed by default; untested against Metriport's live sandbox). Without them those routes return 503 with instructions.

## Roadmap
- [x] Seeded deterministic engine, age/sex reference ranges, condition profiles (`engine/`)
- [ ] More conditions, labs, medications, longitudinal timelines
- [x] ECG waveform generator (`GET /v1/signals/ecg`)
- [x] More rhythms (bradycardia, tachycardia, AFib, VT, PVC, PAC), PPG and HRV from shared beat times
- [x] CGM glucose, 12-lead ECG, respiration, SpO2; AFib and sleep-apnea condition profiles drive rhythm and apnea
- [x] BP waveform, accelerometer/steps, EEG bands
- [ ] Multi-channel EEG, gyroscope/GPS, temperature, conditions that change ECG morphology (ST changes, blocks)
- [x] **FHIR R4** output (`/fhir/$generate`, `/fhir/Patient`, `/fhir/metadata`, NDJSON)
- [ ] FHIR: Encounter, MedicationStatement, DiagnosticReport, Device, bulk `$export`, official HL7 validator in CI
- [x] **HL7 v2** ADT and ORU messages incl. MLLP listener/sender
- [ ] HL7 v2: ORM/ORU orders and results flows, more ADT events, conformance profile validation
- [x] Cohort generation (up to 50,000 patients) and CSV/NDJSON/Parquet export
- [x] `POST /v1/cohorts` (JSON, FHIR Bundle/NDJSON, HL7 batch)
- [x] OpenAPI 3.1 spec (`/openapi.json`, Swagger UI at `/docs`, generated from the code)
- [ ] Scenarios, live streaming (SSE/WebSocket), fault injection
- [x] **MCP server** for AI agents (stdio + optional Streamable HTTP): 7 tools, 3 resources, 1 prompt
- [ ] Build-verify and publish the Docker image; client libraries generated from the OpenAPI spec

## Standards & compliance
Synthetic by construction: no real patient data is used or required. The project aims to support **HIPAA**, **HITRUST**, **HL7 v2** and **FHIR R4** testing workflows. It is **not** itself certified by any body; certification applies to organizations and systems, not to a data generator. Reference values are approximations for simulation and **must not be used for clinical decisions**.

## More
[FAQ](docs/FAQ.md) · [Roadmap](ROADMAP.md) · [Changelog](CHANGELOG.md) · [Compliance notes](docs/compliance.md) · [Security](SECURITY.md)

## Contributing
See [CONTRIBUTING.md](CONTRIBUTING.md). Contributions are welcome — especially clinicians reviewing reference ranges, and new condition profiles (see `engine/conditions.js`), signal generators and FHIR/HL7 mappers. Open an issue or PR; add tests under `test/`.

## Project layout
- `engine/` — pure, seeded generation logic (`rng`, `reference`, `conditions`, `patient`)
- `controllers/`, `routes/`, `server.js` — Express API
- `healthdata/` — legacy static fixtures
- `functions/` — Firebase webhook function (Metriport)

## License
[GNU AGPL-3.0](LICENSE). If you run a modified version as a network service, you must offer its source to its users.

## 📖 Citation

Please reference if you use BioData Simulator:

```
@software{Michel_BiodataSimulator_2022,
author = {Michel, Eric},
month = {02},
title = {{BiodataSimulator}},
url = {https://github.com/mobeloper/biodata_simulator_api},
year = {2022}
}
```

## FHIR R4
```bash
# One synthetic patient as a FHIR collection Bundle, with an ECG and 1 day of CGM
curl "http://localhost:8080/fhir/\$generate?seed=1&age=60&sex=female&condition=type2_diabetes&signals=ecg,cgm"
# Cohort of 10 patients (searchset Bundle) / NDJSON stream / capability statement
curl "http://localhost:8080/fhir/Patient?_count=10&sex=male&condition=hypertension"
curl "http://localhost:8080/fhir/\$generate?seed=1&_format=ndjson"
curl "http://localhost:8080/fhir/metadata"
```
- `/fhir/$generate` accepts GET query or POST JSON body: `seed`, `age`, `sex`, `condition`, `severity`, `date` (anchor timestamp, default `2026-01-01T00:00:00Z`), `signals` (comma list of `ecg,ecg12,ppg,hrv,bp,cgm,resp,spo2,accel,steps,eeg`), plus the signal parameters (`durationSec`, `fs`, `rhythm`, `days`, ...).
- Every resource carries `meta.security` = `HTEST` (test health data) and a `synthetic` tag. Patient names are placeholders.
- Vitals and labs use LOINC and UCUM (BP as the 85354-9 panel); Conditions carry SNOMED CT and ICD-10-CM; waveforms and CGM are `valueSampledData` (period in ms, missing readings as `E`). Waveform/signal observation codes use a project-local code system because no standard code was verified for them. Steps use LOINC 55423-8.
- Status: structure is covered by unit tests (ids, references, SampledData shape, tags). A CI job now runs it through the **official HL7 FHIR Validator** (see [Validation](#validation-fhir-and-hl7)); the **live badge at the top** shows whether it currently passes. Its first run found 3 real defects (the SpO2 profile code, duplicate resource ids when requesting `bp`/`spo2` signals, and a sample URL); all three are fixed in code and covered by unit tests, and [#25](https://github.com/mobeloper/biodata_simulator_api/issues/25) tracks confirming a green run. No terminology validation is blocking yet ([#27](https://github.com/mobeloper/biodata_simulator_api/issues/27)), and waveform observations use a project-local code system ([#26](https://github.com/mobeloper/biodata_simulator_api/issues/26), [#28](https://github.com/mobeloper/biodata_simulator_api/issues/28)).

## HL7 v2
```bash
curl "http://localhost:8080/hl7/adt?seed=1&age=60&sex=female&condition=type2_diabetes"            # ADT^A01 admit
curl "http://localhost:8080/hl7/adt?event=A03&seed=1"                                              # discharge (A01, A03, A04, A08)
curl "http://localhost:8080/hl7/oru?seed=1&condition=hypertension&signals=ecg,cgm&durationSec=10"  # ORU^R01 results
curl "http://localhost:8080/hl7/oru?seed=1&_format=json"                                           # segments as JSON
```
Messages are HL7 v2.5.1 ER7 (`x-application/hl7-v2+er7`, `\r` segment separators) and accept the same parameters as the FHIR endpoints (`seed`, `age`, `sex`, `condition`, `severity`, `date`, `signals`, plus `patientClass=I|O|E`). The same parameters give the same patient in FHIR and HL7.
- **Synthetic marking:** MSH-11 is `T` (training/test), PID-3 uses the `SYNTHETIC` assigning authority, and a `ZSY` segment states the data is synthetic (`zsy=false` removes it).
- **ADT:** `MSH, EVN, PID, PV1`, plus `DG1` (ICD-10-CM) for each condition (except A03).
- **ORU^R01:** one `OBR` for vitals and labs, with `OBX` rows carrying LOINC codes, UCUM units, reference ranges (age/sex ±2 SD, or clinical cut-offs for SpO2, fasting glucose and HbA1c) and `H`/`L`/`N` flags. Each requested signal gets its own `OBR`. Waveforms are `OBX` of type `NA` (numeric array, `^`-separated) with an `NTE` giving the sampling rate; 12-lead ECG and accelerometer use the OBX sub-ID for lead/axis. Signal codes use the local coding system `L`.
- **MLLP:** set `MLLP_PORT=2575` to start a listener (binds `127.0.0.1` unless `MLLP_HOST` is set) that ACKs every message (`AA`, or `AE` if unparseable). To push generated messages into your own interface engine or system under test: `node scripts/hl7-send.js <host> <port> <adt|oru> seed=1 condition=hypertension signals=ecg`.
- **Status:** covered by unit tests (segment structure, field positions, escaping, ACKs, an MLLP round trip). A CI job now parses it with **HAPI**, the reference open-source HL7 v2 library (see [Validation](#validation-fhir-and-hl7)); all 47 generated messages pass in CI and every negative control is rejected (live badge at the top). That is parser/data-type validation by one library; no formal conformance profile is checked ([#36](https://github.com/mobeloper/biodata_simulator_api/issues/36)), so treat the segment details as a good-faith baseline.

## Cohorts and bulk export (CSV, NDJSON, Parquet)
```bash
# 10,000 patients, 40-70 y, 60% female, 20% type 2 diabetes + 30% hypertension, as Parquet for pandas/Spark/DuckDB
curl -o patients.parquet "http://localhost:8080/v1/export/patients?n=10000&seed=7&ageMin=40&ageMax=70&femalePct=60&mix=type2_diabetes:0.2,hypertension:0.3&format=parquet"
# one signal for every patient in the cohort, tidy long format with ground-truth labels
curl -o ecg.csv "http://localhost:8080/v1/export/signals/ecg?n=100&durationSec=10&fs=250&mix=afib:0.5&format=csv"
curl "http://localhost:8080/v1/export"   # formats, signals, parameters, row limits
```
- **Formats:** `csv` (RFC 4180, CRLF, empty cell = missing), `ndjson` and `jsonl` (one object per line, `null` = missing; `jsonl` adds the LLM styles below), `parquet` (typed columns, nulls preserved). CSV and NDJSON stream; Parquet is built in memory.
- **Cohort parameters:** `n` (1–50,000), `seed`, `ageMin`, `ageMax`, `femalePct`, `mix=condition:fraction,...` (rest are healthy), `severity` (otherwise a mild/moderate/severe mix). Patient `i` uses seed `<seed>-<i>`, so a larger `n` extends a smaller cohort. Each patient's condition drives their signals (AFib rhythm, apnea, CGM profile).
- **Signals:** `/v1/export/signals/{ecg,ecg12,ppg,bp,resp,spo2,cgm,accel,eeg,hrv,steps}` plus the usual signal parameters. Rows are one per sample with label columns for supervised learning: `r_peak` and `beat_type` (ECG), `systolic_peak` (PPG/BP), `breath_start` and `apnea` (respiration/SpO2), `meal_carbs_g` (CGM), `step` (accelerometer), `event` (EEG). 12-lead ECG has a `lead` column.
- **Limits:** about 5 million rows for CSV/NDJSON and 2 million for Parquet per request; larger requests get a 400 asking you to reduce `n`, `durationSec` or `fs`. Every response carries `X-Synthetic-Data: true`.
- **Verified:** Parquet output was read back with `pyarrow` as well as with the JS reader used in the tests.

### JSONL for LLMs and AI agents
`format=jsonl` writes the same rows as NDJSON (`application/jsonl`, `.jsonl`) and, for patients, adds a `style`:
```bash
# natural-language narratives for retrieval / embeddings / pretraining: {"id","text","metadata"}
curl "http://localhost:8080/v1/export/patients?n=1000&format=jsonl&style=text&mix=type2_diabetes:0.3"
# chat-format supervised examples (system/user/assistant) with the ground-truth condition as the answer
curl "http://localhost:8080/v1/export/patients?n=1000&format=jsonl&style=chat&mix=hypertension:0.3,copd:0.2"
# column schemas and options for tool discovery
curl "http://localhost:8080/v1/export"
```
- `style=records` (default) is one JSON object per row; `text` and `chat` are only available for `/v1/export/patients` with `format=jsonl` (signals are numeric time series, so they stay `records`).
- `chat` lines are OpenAI-style `{"messages":[...]}` records you can use to evaluate or fine-tune a model or agent on a classification task. The system prompt states the patients are synthetic. Note that findings such as the cardiac rhythm and the apnea index are included in the prompt, so `afib` and `sleep_apnea` are easy cases by construction.
- Intended for testing and evaluating models and agent workflows on synthetic data. It is not a clinical decision tool and the condition profiles are simplified.
- `GET /v1/export` returns every table's column names and types, so an agent can discover the data without reading the docs.

## Cohorts: `POST /v1/cohorts`
```bash
curl -X POST localhost:8080/v1/cohorts -H 'content-type: application/json' \
  -d '{"n":200,"seed":5,"ageMin":40,"ageMax":70,"femalePct":60,"mix":{"type2_diabetes":0.25,"hypertension":0.25}}'
```
Returns `{id, params, summary, patients}`: the summary (sex split, age range, condition and severity counts, mean vitals) lets you check the cohort matches what you asked for. The `id` is derived from the parameters, and patient `i` has seed `<seed>-<i>`, so the same request always returns the same cohort and a larger `n` extends a smaller one.
- `output=fhir` returns one FHIR Bundle for the whole cohort (n ≤ 500), `fhir-ndjson` one resource per line (n ≤ 5,000), and `hl7` an HL7 batch file (`FHS/BHS … BTS/FTS`) of ADT messages, or ORU with `message=oru` (n ≤ 2,000). Add `signals=ecg,cgm` to FHIR or ORU output for per-patient signals (n ≤ 25 for a Bundle or ORU batch, ≤ 100 for NDJSON). Each patient's own condition drives their signals.
- Larger cohorts: use `/v1/export/patients` and `/v1/export/signals/{name}` (CSV, NDJSON, JSONL, Parquet).

## API reference (OpenAPI)
Interactive docs at **`/docs`** (Swagger UI served from the package, so it works offline), the machine-readable spec at **`/openapi.json`**, and a committed copy in [`openapi.json`](openapi.json). The spec is generated from the code (`openapi/spec.js`): condition, rhythm, signal and state enums come straight from the engine, and a test fails if a route is added without documenting it or the spec lists a path that doesn't exist. `npm run openapi` rewrites `openapi.json`; CI checks it is up to date. Use it to generate client libraries or to give an AI agent the full tool surface.

## MCP server (for AI agents)
A [Model Context Protocol](https://modelcontextprotocol.io) server lets agents (Claude Desktop, Claude Code, Cursor, custom agents) generate synthetic patients, signals, FHIR and HL7 on demand. It calls the engine directly, with no HTTP round trip.

```jsonc
// Claude Desktop / Cursor / any MCP client config (stdio)
{ "mcpServers": { "biodata-simulator": { "command": "node", "args": ["/absolute/path/to/biodata_simulator_api/mcp/stdio.js"] } } }
```
```bash
claude mcp add biodata-simulator -- node /absolute/path/to/biodata_simulator_api/mcp/stdio.js   # Claude Code
npm run mcp                                                                                     # run it by hand
```
| Tool | What it does |
|---|---|
| `list_capabilities` | Conditions, signals, rhythms, EEG states, formats, standards. Call first. |
| `generate_patient` | One patient with age/sex/condition-dependent vitals and labs (LOINC-coded). |
| `generate_signal` | Any of the 11 signals. Returns metadata, metrics, ground-truth labels and a **short preview** (`max_samples`, default 100) with min/max/mean of the full array and a `_truncated` note, so results fit in an agent's context. |
| `generate_cohort` | N patients with a summary (sex, age, condition counts, mean vitals) and the first `patient_limit` patients. |
| `generate_fhir_bundle` | One patient as a FHIR R4 Bundle (optionally with signals), or just a resource index. |
| `generate_hl7_message` | ADT (A01/A03/A04/A08) or ORU^R01 as an array of segments. |
| `export_dataset_file` | Writes a full dataset (patients, or any signal for a whole cohort) as CSV/NDJSON/JSONL/Parquet and returns the file path, row count and columns; the agent then reads the file. JSONL supports `style=text\|chat`. |

Resources: `biodata://capabilities`, `biodata://schemas/export` (column schemas), `biodata://openapi`. Prompt: `build_test_dataset`. Read-only tools carry `readOnlyHint` annotations; errors come back as tool errors with a clear message, not crashes.

- **Files:** `export_dataset_file` writes only inside `MCP_OUTPUT_DIR` (default `<tmp>/biodata-simulator-exports`); the file name is sanitized, so a caller cannot choose another directory.
- **Remote (optional):** `MCP_HTTP=true npm start` also serves a stateless Streamable HTTP endpoint at `POST /mcp`. It has no file-export tool, and `MCP_TOKEN=<secret>` requires `Authorization: Bearer <secret>`. If you expose it beyond localhost, put it behind TLS and authentication.
- All data is synthetic. Agents should not use it for clinical decisions; the server instructions say so.

## Validation (FHIR and HL7)
Generated output is checked by external tools, not just by this project's own tests (`.github/workflows/validate-standards.yml`, also runnable locally):
```bash
bash validation/run.sh all      # or: fhir | hl7     (npm run validate:standards)
```
- **FHIR R4:** the official [HL7 FHIR Validator](https://github.com/hapifhir/org.hl7.fhir.core) (`validator_cli.jar` 7.0.6, pinned and verified against a SHA-256 before it runs) checks about 27 generated resources and bundles: every condition profile, all 11 signals, a cohort bundle, a searchset, the CapabilityStatement and the OperationDefinition. It validates structure and the FHIR vital-sign profiles. By default no terminology server is used; a second, non-blocking CI step also checks LOINC/SNOMED/ICD-10 codes against `tx.fhir.org`.
- **HL7 v2.5.1:** [HAPI](https://hapifhir.github.io/hapi-hl7v2/) 2.6.0 parses about 47 generated messages (ADT A01/A03/A04/A08 and ORU^R01 with every signal) with its default validation rules (data-type formats such as TS, DT, NM, SI) and the v2.5.1 message model, and checks the version, processing id `T`, structure name and that each message re-encodes. HAPI is the reference open-source library; HL7 International publishes no official command-line validator for v2 messages, and **no formal conformance profile is checked**.
- **Negative controls:** both validators are also run on deliberately broken inputs (`validation/negative/`) and the job fails if any is accepted, because a validator that accepts everything proves nothing.
- **Current result:** see the live badge at the top of this README or the [workflow runs](https://github.com/mobeloper/biodata_simulator_api/actions/workflows/validate-standards.yml). Findings from the first run are tracked in [#22](https://github.com/mobeloper/biodata_simulator_api/issues/22)–[#25](https://github.com/mobeloper/biodata_simulator_api/issues/25).
- **Needs** Node, Java 17+ and (for HL7) Maven; the first FHIR run downloads about 195 MB into `validation/.cache`.
