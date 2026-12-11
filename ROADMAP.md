# Roadmap

Order of work: realistic generation first, then FHIR/HL7 output.

1. **Foundation**: CI, Docker, input validation, error handling, `/healthz`
2. **Realistic engine**: time-series signals (HR/HRV, ECG, PPG, respiration, CGM glucose, accelerometer) with noise and artifacts; more conditions, labs, medications; longitudinal timelines
3. **Standards**: FHIR R4 (done: Patient, Observation, Condition, Bundle, NDJSON; next: Encounter, MedicationStatement, DiagnosticReport, `$export`, validator in CI), HL7 v2 (done: ADT, ORU, MLLP; next: orders/results flows, profile validation), CSV/NDJSON/Parquet (done), OpenAPI docs
4. **Scale & AI workflows**: cohorts, scenarios, streaming, fault injection, ground-truth labels, MCP server, Python/JS clients
5. **Trust**: compliance docs, hardening guide, fidelity report against published statistics

Track progress in GitHub issues and Projects. Want to help? See [CONTRIBUTING.md](CONTRIBUTING.md).
