# Roadmap

The roadmap lives in **GitHub issues and milestones**; the backlog tables below are generated from them (`npm run sync:roadmap`), so they cannot drift. Status as of this release: **alpha**. ✅ done and tested · ⚠️ done, with known findings · 🗓 planned · 💬 open for discussion.

## Where we are

| Area | Status | Notes |
|---|---|---|
| Engine: seeded patients, 10 condition profiles plus healthy, 11 biosignals with shared physiology | ✅ | Reference ranges and waveform shapes are simplified and **not clinician-reviewed** ([#6](https://github.com/mobeloper/biodata_simulator_api/issues/6), [#37](https://github.com/mobeloper/biodata_simulator_api/issues/37), [#70](https://github.com/mobeloper/biodata_simulator_api/issues/70)) |
| Web app (`web/`): signal gallery and explorer, patients and cohorts, design system | ✅ | Live at https://biodata-simulator.vercel.app (static, runs the engine in the browser). Next: optional API mode ([#105](https://github.com/mobeloper/biodata_simulator_api/issues/105)), no-third-party-requests test ([#104](https://github.com/mobeloper/biodata_simulator_api/issues/104)) |
| Cohorts (`POST /v1/cohorts`), bulk export (CSV, NDJSON, JSONL, Parquet), OpenAPI 3.1, Swagger UI, MCP server | ✅ | MCP is tested with the SDK client only ([#58](https://github.com/mobeloper/biodata_simulator_api/issues/58)) |
| HL7 v2.5.1 (ADT, ORU, batch, MLLP) | ✅ | **HAPI validates all 47 generated messages in CI and rejects every negative control.** Parser validation only: no formal conformance profile yet ([#36](https://github.com/mobeloper/biodata_simulator_api/issues/36)) |
| FHIR R4 (Patient, Condition, Observation, Bundle, NDJSON, CapabilityStatement) | ✅ | **Passes the official HL7 FHIR Validator in CI** (27 resources/bundles, 0 errors; no terminology server). Its first run found 3 defects, all fixed ([#22](https://github.com/mobeloper/biodata_simulator_api/issues/22), [#23](https://github.com/mobeloper/biodata_simulator_api/issues/23), [#24](https://github.com/mobeloper/biodata_simulator_api/issues/24)). Open: the informational terminology check still fails on display names ([#27](https://github.com/mobeloper/biodata_simulator_api/issues/27)), a CodeSystem for our local signal codes ([#26](https://github.com/mobeloper/biodata_simulator_api/issues/26)), `performer`/Device ([#30](https://github.com/mobeloper/biodata_simulator_api/issues/30)), narrative ([#32](https://github.com/mobeloper/biodata_simulator_api/issues/32)); making checks required ([#25](https://github.com/mobeloper/biodata_simulator_api/issues/25)) |
| CI: tests on Node 20/22, `npm audit`, OpenAPI freshness, external validators | ✅ | No lint step yet ([#65](https://github.com/mobeloper/biodata_simulator_api/issues/65)) |
| Dockerfile / docker-compose | ⚠️ | Never build-verified here; no published image ([#14](https://github.com/mobeloper/biodata_simulator_api/issues/14), [#64](https://github.com/mobeloper/biodata_simulator_api/issues/64)) |
| Web app next steps: ECG paper mode, compare mode, multi-signal monitor, Web Worker, FHIR/HL7 viewers, mobile layout, accessibility and end-to-end tests | 🗓 | [#112](https://github.com/mobeloper/biodata_simulator_api/issues/112), [#114](https://github.com/mobeloper/biodata_simulator_api/issues/114), [#115](https://github.com/mobeloper/biodata_simulator_api/issues/115), [#117](https://github.com/mobeloper/biodata_simulator_api/issues/117), [#119](https://github.com/mobeloper/biodata_simulator_api/issues/119), [#124](https://github.com/mobeloper/biodata_simulator_api/issues/124), [#128](https://github.com/mobeloper/biodata_simulator_api/issues/128), [#129](https://github.com/mobeloper/biodata_simulator_api/issues/129) (all labelled `web`) |
| Medications, longitudinal timelines, more conditions and labs | 🗓 | [#39](https://github.com/mobeloper/biodata_simulator_api/issues/39), [#40](https://github.com/mobeloper/biodata_simulator_api/issues/40), [#3](https://github.com/mobeloper/biodata_simulator_api/issues/3), [#4](https://github.com/mobeloper/biodata_simulator_api/issues/4), [#5](https://github.com/mobeloper/biodata_simulator_api/issues/5), [#7](https://github.com/mobeloper/biodata_simulator_api/issues/7) |
| Scenarios, live streaming, fault injection | 🗓 | [#51](https://github.com/mobeloper/biodata_simulator_api/issues/51), [#52](https://github.com/mobeloper/biodata_simulator_api/issues/52), [#53](https://github.com/mobeloper/biodata_simulator_api/issues/53) |
| WFDB/EDF and OMOP export, generated client libraries | 🗓 | [#54](https://github.com/mobeloper/biodata_simulator_api/issues/54), [#55](https://github.com/mobeloper/biodata_simulator_api/issues/55), [#57](https://github.com/mobeloper/biodata_simulator_api/issues/57) |
| Trust: clinician review, fidelity report, hardening, supply-chain checks, performance evidence | 🗓 | [#70](https://github.com/mobeloper/biodata_simulator_api/issues/70), [#50](https://github.com/mobeloper/biodata_simulator_api/issues/50), [#62](https://github.com/mobeloper/biodata_simulator_api/issues/62), [#63](https://github.com/mobeloper/biodata_simulator_api/issues/63), [#68](https://github.com/mobeloper/biodata_simulator_api/issues/68) |
| FHIR access patterns: read by id, search, transaction bundles, US Core/IPS profiles | 🗓 | [#71](https://github.com/mobeloper/biodata_simulator_api/issues/71), [#72](https://github.com/mobeloper/biodata_simulator_api/issues/72), [#73](https://github.com/mobeloper/biodata_simulator_api/issues/73), [#74](https://github.com/mobeloper/biodata_simulator_api/issues/74) |
| Reproducibility and fairness: seed-stability policy with golden tests, skin-tone pulse-oximetry bias | 🗓 | [#93](https://github.com/mobeloper/biodata_simulator_api/issues/93), [#81](https://github.com/mobeloper/biodata_simulator_api/issues/81) |
| Developer experience: CLI, typed library, examples, demo stack, signal viewer | 🗓 | [#88](https://github.com/mobeloper/biodata_simulator_api/issues/88), [#89](https://github.com/mobeloper/biodata_simulator_api/issues/89), [#91](https://github.com/mobeloper/biodata_simulator_api/issues/91), [#90](https://github.com/mobeloper/biodata_simulator_api/issues/90), [#92](https://github.com/mobeloper/biodata_simulator_api/issues/92) |
| Open questions (discussion only, no milestone): HealthKit/Open mHealth exports, C-CDA, X12 claims | 💬 | [#101](https://github.com/mobeloper/biodata_simulator_api/issues/101), [#102](https://github.com/mobeloper/biodata_simulator_api/issues/102), [#103](https://github.com/mobeloper/biodata_simulator_api/issues/103) |

## Backlog by milestone

<!-- BACKLOG:START (generated by scripts/sync-roadmap.js: do not edit by hand) -->
_113 open issues. 🌱 good first issue · 🩺 needs clinical review · 🐛 bug found by our own validators · 🧩 epic · 🔧 a pull request is open. Filter by label on GitHub: [good first issue](https://github.com/mobeloper/biodata_simulator_api/issues?q=is%3Aopen+label%3A%22good+first+issue%22), [help wanted](https://github.com/mobeloper/biodata_simulator_api/issues?q=is%3Aopen+label%3A%22help+wanted%22), [clinical-review](https://github.com/mobeloper/biodata_simulator_api/issues?q=is%3Aopen+label%3Aclinical-review)._

### v0.2 Validated standards (3/24 done)
Make FHIR and HL7 output verifiably standards-conformant: green external validators, the findings they surfaced, and the missing FHIR/HL7 pieces.

| Issue | Title | Area | Difficulty | Status |
|---|---|---|---|---|
| [#22](https://github.com/mobeloper/biodata_simulator_api/issues/22) | FHIR: SpO2 Observation fails the oxygensat profile (missing LOINC 2708-6) 🌱 🐛 | fhir | beginner | ✅ done |
| [#23](https://github.com/mobeloper/biodata_simulator_api/issues/23) | FHIR: duplicate resource ids when signals=bp or signals=spo2 is requested 🌱 🐛 | fhir | beginner | ✅ done |
| [#24](https://github.com/mobeloper/biodata_simulator_api/issues/24) | Validation samples: use a non-example base URL (CapabilityStatement implementation.url) 🌱 🐛 | fhir | beginner | ✅ done |
| [#25](https://github.com/mobeloper/biodata_simulator_api/issues/25) | Make the "Validate FHIR and HL7 output" workflow green on main and require it on PRs  | validation | intermediate | open |
| [#26](https://github.com/mobeloper/biodata_simulator_api/issues/26) | FHIR: serve a CodeSystem for the project-local signal codes  | fhir | intermediate | open |
| [#27](https://github.com/mobeloper/biodata_simulator_api/issues/27) | FHIR: review the terminology-enabled validation (LOINC/SNOMED/ICD-10 against tx.fhir.org) and fix findings 🌱 | fhir | beginner | open |
| [#28](https://github.com/mobeloper/biodata_simulator_api/issues/28) | FHIR: use standard codes (IEEE 11073 MDC / LOINC) for waveform Observations instead of the local code system 🩺 | fhir | advanced | open |
| [#29](https://github.com/mobeloper/biodata_simulator_api/issues/29) | FHIR: add Encounter and link Observations to it  | fhir | intermediate | open |
| [#30](https://github.com/mobeloper/biodata_simulator_api/issues/30) | FHIR: add Device and Observation.device/performer for wearable signals  | fhir | intermediate | open |
| [#31](https://github.com/mobeloper/biodata_simulator_api/issues/31) | FHIR: add DiagnosticReport grouping panels and ECG/EEG studies  | fhir | intermediate | open |
| [#32](https://github.com/mobeloper/biodata_simulator_api/issues/32) | FHIR: optional human-readable narrative (text.div) for Patient and Condition  | fhir | intermediate | open |
| [#33](https://github.com/mobeloper/biodata_simulator_api/issues/33) | FHIR: asynchronous Bulk Data $export for cohorts  | fhir | advanced | open |
| [#34](https://github.com/mobeloper/biodata_simulator_api/issues/34) | HL7 v2: more ADT events (A02 transfer, A11 cancel admit, A12, A13, A28, A31)  | hl7 | intermediate | open |
| [#35](https://github.com/mobeloper/biodata_simulator_api/issues/35) | HL7 v2: orders and results flow (ORM^O01 / OML and linked ORU)  | hl7 | advanced | open |
| [#36](https://github.com/mobeloper/biodata_simulator_api/issues/36) | HL7 v2: validate with a second independent parser/engine and add a conformance-profile check  | hl7 | intermediate | open |
| [#71](https://github.com/mobeloper/biodata_simulator_api/issues/71) | FHIR: read Patient and Observation by id (stateless ids that encode the seed)  | fhir | intermediate | open |
| [#72](https://github.com/mobeloper/biodata_simulator_api/issues/72) | FHIR: search Observation and Condition by patient, category, code and date  | fhir | intermediate | open |
| [#73](https://github.com/mobeloper/biodata_simulator_api/issues/73) | FHIR: transaction Bundle option and paging links so output loads into a real FHIR server  | fhir | intermediate | open |
| [#74](https://github.com/mobeloper/biodata_simulator_api/issues/74) | FHIR: conformance to US Core and the International Patient Summary profiles  | fhir | advanced | open |
| [#75](https://github.com/mobeloper/biodata_simulator_api/issues/75) | Testing: HL7 and FHIR parity tests (same patient gives the same facts in both)  | fhir | intermediate | open |
| [#76](https://github.com/mobeloper/biodata_simulator_api/issues/76) | OpenAPI: precise response schemas for every endpoint and response-validation tests  | api | intermediate | open |
| [#77](https://github.com/mobeloper/biodata_simulator_api/issues/77) | Testing: fuzz the API against /openapi.json in CI  | infra | intermediate | open |
| [#78](https://github.com/mobeloper/biodata_simulator_api/issues/78) | API: consistent problem+json errors and input validation on all /v1 endpoints  | api | intermediate | open |
| [#79](https://github.com/mobeloper/biodata_simulator_api/issues/79) | API: GET /v1/capabilities (conditions, signals, parameters and limits) 🌱 | api | beginner | open |

### v0.3 Realism and coverage (0/27 done)
More conditions, labs, medications, signals and clinically-reviewed reference data.

| Issue | Title | Area | Difficulty | Status |
|---|---|---|---|---|
| [#3](https://github.com/mobeloper/biodata_simulator_api/issues/3) | Add obesity / BMI-driven profile 🌱 | conditions | intermediate | 🔧 PR #20 |
| [#4](https://github.com/mobeloper/biodata_simulator_api/issues/4) | Add chronic kidney disease (CKD) profile  | conditions | intermediate | open |
| [#5](https://github.com/mobeloper/biodata_simulator_api/issues/5) | Add anemia profile and hemoglobin lab  | conditions | intermediate | open |
| [#6](https://github.com/mobeloper/biodata_simulator_api/issues/6) | Clinician review: age/sex reference ranges 🩺 | docs | beginner | open |
| [#7](https://github.com/mobeloper/biodata_simulator_api/issues/7) | Add lipid panel labs (LDL, HDL, triglycerides) 🌱 | engine | beginner | 🔧 PR #18 |
| [#37](https://github.com/mobeloper/biodata_simulator_api/issues/37) | Engine: move reference ranges into data files with a citation for every value 🩺 | engine | intermediate | open |
| [#38](https://github.com/mobeloper/biodata_simulator_api/issues/38) | Signals: age- and fitness-dependent HRV  | signals | intermediate | open |
| [#39](https://github.com/mobeloper/biodata_simulator_api/issues/39) | Engine: medications model (drug classes that shift vitals and labs) 🩺 | conditions | advanced | open |
| [#40](https://github.com/mobeloper/biodata_simulator_api/issues/40) | Engine: longitudinal patient timelines (weeks to years, with progression and encounters) 🧩 | engine | advanced | open |
| [#41](https://github.com/mobeloper/biodata_simulator_api/issues/41) | Signals: ECG morphology for conditions (ST changes, bundle branch blocks, long QT, AV blocks, hyperkalaemia) 🩺 | signals | advanced | open |
| [#42](https://github.com/mobeloper/biodata_simulator_api/issues/42) | Signals: multi-channel EEG (10-20 montage) with artifacts and a sleep hypnogram  | signals | advanced | open |
| [#43](https://github.com/mobeloper/biodata_simulator_api/issues/43) | Signals: continuous skin/body temperature (circadian rhythm, fever, wearable offset)  | signals | intermediate | open |
| [#44](https://github.com/mobeloper/biodata_simulator_api/issues/44) | Signals: couple motion artifacts (accelerometer) to ECG/PPG quality  | signals | advanced | open |
| [#45](https://github.com/mobeloper/biodata_simulator_api/issues/45) | Condition: respiratory infection / pneumonia profile 🌱 | conditions | beginner | open |
| [#46](https://github.com/mobeloper/biodata_simulator_api/issues/46) | Condition: hyperthyroidism and hypothyroidism profiles 🌱 | conditions | beginner | open |
| [#47](https://github.com/mobeloper/biodata_simulator_api/issues/47) | Condition and signal: Parkinson's resting tremor in the accelerometer  | signals | intermediate | open |
| [#48](https://github.com/mobeloper/biodata_simulator_api/issues/48) | Conditions: pregnancy (gestational BP, pre-eclampsia) and neonatal/paediatric reference ranges 🩺 | conditions | advanced | open |
| [#49](https://github.com/mobeloper/biodata_simulator_api/issues/49) | API: unit system option (SI/US): mmol/L glucose, degrees F, kPa  | engine | intermediate | open |
| [#50](https://github.com/mobeloper/biodata_simulator_api/issues/50) | Testing: statistical fidelity report against published population statistics (e.g. NHANES summaries) 🩺 | testing | advanced | open |
| [#80](https://github.com/mobeloper/biodata_simulator_api/issues/80) | Physiology: couple heart rate, respiration, BP and SpO2 to the activity timeline (exertion and recovery) 🧩 | signals | advanced | open |
| [#81](https://github.com/mobeloper/biodata_simulator_api/issues/81) | Fairness: pulse-oximetry bias by skin tone and other demographic-aware options 🩺 | signals | advanced | open |
| [#82](https://github.com/mobeloper/biodata_simulator_api/issues/82) | Engine: time-of-day parameter (circadian vitals and nocturnal BP dipping)  | engine | intermediate | open |
| [#83](https://github.com/mobeloper/biodata_simulator_api/issues/83) | Labs: basic metabolic panel (Na, K, creatinine, BUN, eGFR) and CBC  | conditions | intermediate | open |
| [#84](https://github.com/mobeloper/biodata_simulator_api/issues/84) | Signals: capnography (EtCO2) waveform  | signals | intermediate | open |
| [#85](https://github.com/mobeloper/biodata_simulator_api/issues/85) | Signals: spirometry flow-volume loop (FEV1/FVC) for COPD and asthma  | signals | intermediate | open |
| [#86](https://github.com/mobeloper/biodata_simulator_api/issues/86) | Signals: sensor and device imperfections (ADC quantization, clipping, sample jitter, clock drift) with device presets  | signals | intermediate | open |
| [#87](https://github.com/mobeloper/biodata_simulator_api/issues/87) | Labs: troponin and BNP with condition shifts  | conditions | intermediate | open |

### v0.4 Scale, scenarios and integrations (2/40 done)
Scenarios, streaming, fault injection, scientific export formats (WFDB/EDF, OMOP), client libraries, tutorials.

| Issue | Title | Area | Difficulty | Status |
|---|---|---|---|---|
| [#51](https://github.com/mobeloper/biodata_simulator_api/issues/51) | Scenarios: scripted episodes (YAML/JSON) such as ICU deterioration or arrhythmia onset 🧩 | engine | advanced | open |
| [#52](https://github.com/mobeloper/biodata_simulator_api/issues/52) | API: live streaming of vitals and waveforms (SSE / WebSocket) at real sampling rates  | api | advanced | open |
| [#53](https://github.com/mobeloper/biodata_simulator_api/issues/53) | Robustness testing: fault and edge-case injection (missing data, out-of-range values, duplicates, late and malformed messages)  | engine | intermediate | open |
| [#54](https://github.com/mobeloper/biodata_simulator_api/issues/54) | Export: WFDB (PhysioNet) and EDF+ files for ECG/EEG/PPG  | signals | advanced | open |
| [#55](https://github.com/mobeloper/biodata_simulator_api/issues/55) | Export: OMOP CDM tables for cohorts (OHDSI)  | export | advanced | open |
| [#56](https://github.com/mobeloper/biodata_simulator_api/issues/56) | Export: gzip/zstd compression and Parquet options  | export | intermediate | open |
| [#57](https://github.com/mobeloper/biodata_simulator_api/issues/57) | API: generated client libraries (Python and TypeScript) from the OpenAPI spec  | api | intermediate | open |
| [#58](https://github.com/mobeloper/biodata_simulator_api/issues/58) | MCP: verify with real clients, document setup, and list the server in MCP registries 🌱 | mcp | beginner | open |
| [#59](https://github.com/mobeloper/biodata_simulator_api/issues/59) | Tutorial: train and evaluate an AFib detector on exported Parquet (notebook)  | docs | intermediate | open |
| [#60](https://github.com/mobeloper/biodata_simulator_api/issues/60) | Tutorial: test a FHIR server and an HL7 interface engine with synthetic data  | docs | intermediate | open |
| [#61](https://github.com/mobeloper/biodata_simulator_api/issues/61) | Docs: GitHub Pages site with versioned API docs and SEO/GEO metadata  | docs | intermediate | ✅ done |
| [#88](https://github.com/mobeloper/biodata_simulator_api/issues/88) | CLI: npx biodata-simulator generate patient\|signal\|cohort  | api | intermediate | open |
| [#89](https://github.com/mobeloper/biodata_simulator_api/issues/89) | Library: package exports map and generated .d.ts types for the engine  | api | intermediate | open |
| [#90](https://github.com/mobeloper/biodata_simulator_api/issues/90) | Demo stack: docker-compose profile with a HAPI FHIR server and an HL7 sink  | infra | intermediate | open |
| [#91](https://github.com/mobeloper/biodata_simulator_api/issues/91) | Examples gallery: curl, Node and Python scripts plus a Postman/Bruno collection 🌱 | docs | beginner | open |
| [#92](https://github.com/mobeloper/biodata_simulator_api/issues/92) | Signal viewer: a /viewer page that plots signals in the browser (offline-capable)  | api | intermediate | ✅ done |
| [#104](https://github.com/mobeloper/biodata_simulator_api/issues/104) | Web: test that the static build makes no third-party requests 🌱 | testing | beginner | open |
| [#105](https://github.com/mobeloper/biodata_simulator_api/issues/105) | Web: optional API mode (NEXT_PUBLIC_API_URL) to view a self-hosted API  | api | intermediate | open |
| [#106](https://github.com/mobeloper/biodata_simulator_api/issues/106) | Web: social preview image (og.png) and Open Graph wiring 🌱 | docs | beginner | open |
| [#107](https://github.com/mobeloper/biodata_simulator_api/issues/107) | Web: "System" theme option and a theme menu 🌱 | - | beginner | open |
| [#108](https://github.com/mobeloper/biodata_simulator_api/issues/108) | Web: route-level error and loading states 🌱 | - | beginner | open |
| [#109](https://github.com/mobeloper/biodata_simulator_api/issues/109) | Web: range bars that show each vital against its normal range 🌱 | - | beginner | open |
| [#110](https://github.com/mobeloper/biodata_simulator_api/issues/110) | Web: display units toggle (SI / US) for glucose and temperature  | - | beginner | open |
| [#111](https://github.com/mobeloper/biodata_simulator_api/issues/111) | Web: download the current signal or cohort as CSV and NDJSON  | export | beginner | open |
| [#112](https://github.com/mobeloper/biodata_simulator_api/issues/112) | Web: ECG paper mode (25 mm/s, 10 mm/mV grid and calibration pulse)  | signals | intermediate | open |
| [#113](https://github.com/mobeloper/biodata_simulator_api/issues/113) | Web: measurement tool on charts (cursor readout, RR and interval calipers)  | signals | intermediate | open |
| [#114](https://github.com/mobeloper/biodata_simulator_api/issues/114) | Web: compare two patients or conditions side by side  | - | intermediate | open |
| [#115](https://github.com/mobeloper/biodata_simulator_api/issues/115) | Web: multi-signal "patient monitor" dashboard with shared physiology  | signals | advanced | open |
| [#116](https://github.com/mobeloper/biodata_simulator_api/issues/116) | Web: live scrolling playback mode with speed control  | signals | intermediate | open |
| [#117](https://github.com/mobeloper/biodata_simulator_api/issues/117) | Web: generate in a Web Worker so long signals and big cohorts never block the UI  | - | intermediate | open |
| [#118](https://github.com/mobeloper/biodata_simulator_api/issues/118) | Web: min/max decimation for very long series  | - | intermediate | open |
| [#119](https://github.com/mobeloper/biodata_simulator_api/issues/119) | Web: syntax highlighting, search and a collapsible tree for the FHIR and HL7 tabs  | fhir | intermediate | open |
| [#120](https://github.com/mobeloper/biodata_simulator_api/issues/120) | Web: richer cohort explorer (histograms, scatter, filters, downloads)  | - | intermediate | open |
| [#121](https://github.com/mobeloper/biodata_simulator_api/issues/121) | Web: embeddable chart route and embed snippet  | - | intermediate | open |
| [#122](https://github.com/mobeloper/biodata_simulator_api/issues/122) | Web: download a chart as PNG or SVG  | - | intermediate | open |
| [#123](https://github.com/mobeloper/biodata_simulator_api/issues/123) | Web: keyboard shortcuts and a command palette (Cmd/Ctrl-K)  | - | intermediate | open |
| [#124](https://github.com/mobeloper/biodata_simulator_api/issues/124) | Web: mobile layout (controls as a bottom sheet, touch charts)  | - | intermediate | open |
| [#125](https://github.com/mobeloper/biodata_simulator_api/issues/125) | Web: interactive "How seeds work" explainer page  | docs | intermediate | open |
| [#126](https://github.com/mobeloper/biodata_simulator_api/issues/126) | Web: make the web app the documentation site (render docs/ at /docs)  | docs | advanced | open |
| [#127](https://github.com/mobeloper/biodata_simulator_api/issues/127) | Web: llms.txt, per-signal structured data and sitemap polish 🌱 | docs | beginner | open |

### v1.0 Trust and distribution (0/23 done)
Security hardening, published images and packages, performance evidence, clinical review process.

| Issue | Title | Area | Difficulty | Status |
|---|---|---|---|---|
| [#14](https://github.com/mobeloper/biodata_simulator_api/issues/14) | Add Dockerfile and docker-compose 🌱 | infra | beginner | open |
| [#62](https://github.com/mobeloper/biodata_simulator_api/issues/62) | Security: optional API-key authentication, rate limiting, helmet and request-size limits for self-hosting  | api | intermediate | open |
| [#63](https://github.com/mobeloper/biodata_simulator_api/issues/63) | Security: Dependabot, CodeQL and an SBOM 🌱 | security | beginner | open |
| [#64](https://github.com/mobeloper/biodata_simulator_api/issues/64) | Distribution: publish a multi-arch Docker image to GHCR (and an npm package) on release  | infra | intermediate | open |
| [#65](https://github.com/mobeloper/biodata_simulator_api/issues/65) | Tooling: ESLint + Prettier and a lint step in CI 🌱 | tech debt | beginner | open |
| [#66](https://github.com/mobeloper/biodata_simulator_api/issues/66) | Tech debt: clean up the legacy controllers (dead code, error handling, validation, /v1 aliases)  | tech debt | intermediate | open |
| [#67](https://github.com/mobeloper/biodata_simulator_api/issues/67) | Tech debt: migrate to Express 5  | tech debt | intermediate | open |
| [#68](https://github.com/mobeloper/biodata_simulator_api/issues/68) | Testing: performance and memory limits for large cohorts and exports  | testing | intermediate | open |
| [#69](https://github.com/mobeloper/biodata_simulator_api/issues/69) | Testing: property-based tests for physiologic bounds across all conditions, ages and seeds  | testing | intermediate | open |
| [#70](https://github.com/mobeloper/biodata_simulator_api/issues/70) | Community: recruit clinical advisors and publish a review process 🩺 | docs | beginner | open |
| [#93](https://github.com/mobeloper/biodata_simulator_api/issues/93) | Reproducibility: seed-stability policy, engineVersion in outputs and golden-file tests  | engine | advanced | open |
| [#94](https://github.com/mobeloper/biodata_simulator_api/issues/94) | Docs: datasheet / model card for the synthetic data 🩺 | docs | intermediate | open |
| [#95](https://github.com/mobeloper/biodata_simulator_api/issues/95) | Docs: one page per signal generator (model, parameters, limits, references) 🌱 | signals | beginner | open |
| [#96](https://github.com/mobeloper/biodata_simulator_api/issues/96) | Docs: determinism guide ("how seeds work") and an RFC/ADR folder with templates 🌱 | docs | beginner | open |
| [#97](https://github.com/mobeloper/biodata_simulator_api/issues/97) | Release process: semantic versioning, tags, GitHub Releases, automation and a Zenodo DOI  | infra | intermediate | open |
| [#98](https://github.com/mobeloper/biodata_simulator_api/issues/98) | Testing: code coverage in CI with a threshold and a badge 🌱 | infra | beginner | open |
| [#99](https://github.com/mobeloper/biodata_simulator_api/issues/99) | CI: macOS and Windows runners  | infra | intermediate | open |
| [#100](https://github.com/mobeloper/biodata_simulator_api/issues/100) | Repo automation: path-based labeler, stale policy and a welcome message for first-time contributors 🌱 | infra | beginner | open |
| [#128](https://github.com/mobeloper/biodata_simulator_api/issues/128) | Web: automated accessibility checks (axe) and a manual audit  | testing | intermediate | open |
| [#129](https://github.com/mobeloper/biodata_simulator_api/issues/129) | Web: Playwright end-to-end smoke tests  | testing | intermediate | open |
| [#130](https://github.com/mobeloper/biodata_simulator_api/issues/130) | Web: visual regression screenshots for key views  | testing | advanced | open |
| [#131](https://github.com/mobeloper/biodata_simulator_api/issues/131) | Web: Lighthouse CI with performance and accessibility budgets  | infra | intermediate | open |
| [#132](https://github.com/mobeloper/biodata_simulator_api/issues/132) | Web: installable PWA with offline support  | - | intermediate | open |

### Unscheduled

| Issue | Title | Area | Difficulty | Status |
|---|---|---|---|---|
| [#101](https://github.com/mobeloper/biodata_simulator_api/issues/101) | [Discussion] Open mHealth, Apple HealthKit and Android Health Connect export formats 🧩 | export | advanced | open |
| [#102](https://github.com/mobeloper/biodata_simulator_api/issues/102) | [Discussion] C-CDA / CCD document generation 🧩 | standards | advanced | open |
| [#103](https://github.com/mobeloper/biodata_simulator_api/issues/103) | [Discussion] X12 837/835 claims (EDI) generator for billing-system tests 🧩 | standards | advanced | open |
| [#133](https://github.com/mobeloper/biodata_simulator_api/issues/133) | [Discussion] Internationalisation of the web app (Spanish first) 🧩 | docs | advanced | open |

### Delivered earlier

| Issue | Title | Area | Difficulty | Status |
|---|---|---|---|---|
| [#1](https://github.com/mobeloper/biodata_simulator_api/issues/1) | Add atrial fibrillation (AFib) condition profile 🌱 | conditions | - | ✅ done |
| [#2](https://github.com/mobeloper/biodata_simulator_api/issues/2) | Add sleep apnea condition profile 🌱 | conditions | - | ✅ done |
| [#8](https://github.com/mobeloper/biodata_simulator_api/issues/8) | Seeded ECG waveform generator  | signals | - | ✅ done |
| [#9](https://github.com/mobeloper/biodata_simulator_api/issues/9) | Continuous glucose monitor (CGM) time series  | signals | - | ✅ done |
| [#10](https://github.com/mobeloper/biodata_simulator_api/issues/10) | HR/HRV (RR interval) generator 🌱 | signals | - | ✅ done |
| [#11](https://github.com/mobeloper/biodata_simulator_api/issues/11) | FHIR R4 Observation mapper for vitals  | fhir | - | ✅ done |
| [#12](https://github.com/mobeloper/biodata_simulator_api/issues/12) | HL7 v2 ORU^R01 message formatter  | hl7 | - | ✅ done |
| [#13](https://github.com/mobeloper/biodata_simulator_api/issues/13) | Add GitHub Actions CI (lint + tests on Node 20/22) 🌱 | - | - | ✅ done |

_Last synced from GitHub: 2026-12-11. Regenerate with `npm run sync:roadmap`._
<!-- BACKLOG:END -->

## How to take part
1. Pick an issue: start with 🌱 *good first issue* (beginner), or any *help wanted* issue that matches your skills. 🩺 *clinical-review* issues need a clinician or biomedical engineer.
2. Comment on the issue to claim it, then follow [CONTRIBUTING.md](CONTRIBUTING.md) (with Claude Code, the recommended path is the [better-oss](https://github.com/mobeloper/better-oss) plugin: `/better-oss:issue-select <issue URL>`). Large items (🧩 epics, `difficulty: advanced`) start with a short design discussion in the issue.
3. Found a gap that is not listed? Open an issue; good ideas get a milestone.
4. Maintainers: after changing issues or milestones, run `npm run sync:roadmap` and commit the result (`node scripts/sync-roadmap.js --check` verifies it is current).
