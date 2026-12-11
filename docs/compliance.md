# Compliance notes

**This project is not certified** by HIPAA, HITRUST, HL7 or any other body. Certification applies to organizations and systems, not to a data generator.

- **PHI**: all records are generated from parametric models and flagged `synthetic: true`. No real patient data is used or stored.
- **Privacy**: generators are not trained on patient records, so there is no memorization or re-identification risk.
- **Standards**: FHIR R4 and HL7 v2.5.1 output are implemented, unit-tested, and checked on every push by external validators in CI (the official HL7 FHIR Validator and HAPI), with deliberately broken inputs that must be rejected. Current result: the FHIR validator reports 0 errors on all generated resources (structure and profiles; no terminology server) and HAPI accepts every generated HL7 message. Known gaps: an informational terminology check against tx.fhir.org still fails on display names, and no formal HL7 v2 conformance profile is checked. This is syntax and profile validation, not certification, and the outputs are a baseline for integration testing, not certified-conformant.
- **Self-hosting**: add TLS and authentication in front of the API; avoid logging request payloads.
- **Clinical use**: not for diagnosis or treatment decisions.

Using synthetic data may help reduce PHI exposure in test environments; confirm requirements with your compliance team.
