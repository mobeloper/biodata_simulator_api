# FAQ

**How do I generate synthetic patient data without PHI?**
Run this API and call `GET /v1/patients?seed=1&age=60&sex=female&condition=type2_diabetes`. Output is generated from parametric models, never from real records.

**Is the output reproducible?**
Yes. The same `seed` and parameters always return the same result.

**Which conditions are supported?**
Healthy, hypertension, type 1/type 2 diabetes, COPD, asthma, heart failure, atrial fibrillation, sleep apnea, fever, sepsis, with `mild|moderate|severe` severity. `GET /v1/export` or the OpenAPI spec lists them. More are welcome via PR.

**Does it support FHIR and HL7?**
Yes, as generated output: FHIR R4 (`/fhir/$generate`, `/fhir/Patient`, NDJSON, cohort Bundles) and HL7 v2.5.1 (ADT and ORU messages, batches, and an MLLP listener/sender). Both are unit-tested, and a CI workflow runs them through the official HL7 FHIR Validator and the HAPI HL7 v2 library (with known-bad inputs that must be rejected). HAPI accepts all 47 generated HL7 messages. The FHIR validator's first run found 3 genuine defects in our output, which are now fixed in code; the live status is the validation badge in the README. Either way, treat both as a baseline for integration testing, not as certified-conformant.

**Which signals can it generate?**
ECG (single and 12-lead, with sinus, bradycardia, tachycardia, AFib, ventricular tachycardia, PVC and PAC rhythms), PPG, HRV, blood-pressure waveform, respiration, SpO2, CGM glucose, accelerometer, daily steps and EEG band activity, each with ground-truth labels. Open `/docs` for the parameters.

**Can AI agents use it?**
Yes: there is an MCP server (`npm run mcp`) and an OpenAPI spec (`/openapi.json`). See the README.

**Is it HIPAA/HITRUST compliant?**
The project is not certified. Because no real patient data is involved it is suited to testing workflows that must avoid PHI. See [compliance.md](compliance.md).

**Can I use it for clinical decisions?**
No. Values are simulation approximations.

**What license?**
AGPL-3.0-or-later.
