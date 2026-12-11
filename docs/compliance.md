# Compliance notes

**This project is not certified** by HIPAA, HITRUST, HL7 or any other body. Certification applies to organizations and systems, not to a data generator.

- **PHI**: all records are generated from parametric models and flagged `synthetic: true`. No real patient data is used or stored.
- **Privacy**: generators are not trained on patient records, so there is no memorization or re-identification risk.
- **Standards**: FHIR R4 and HL7 v2.5.1 output are implemented, unit-tested, and checked on every push by external validators in CI (the official HL7 FHIR Validator and HAPI), with deliberately broken inputs that must be rejected. HAPI accepts every generated HL7 message; the FHIR validator's first run found 3 real defects, now fixed in code (current status: the validation badge in the README). This is syntax and profile validation, not certification: no formal conformance profile is checked, and these outputs are a baseline for integration testing, not certified-conformant.
- **Self-hosting**: add TLS and authentication in front of the API; avoid logging request payloads.
- **Clinical use**: not for diagnosis or treatment decisions.

Using synthetic data may help reduce PHI exposure in test environments; confirm requirements with your compliance team.
