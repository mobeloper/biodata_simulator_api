# Compliance notes

**This project is not certified** by HIPAA, HITRUST, HL7 or any other body. Certification applies to organizations and systems, not to a data generator.

- **PHI**: all records are generated from parametric models and flagged `synthetic: true`. No real patient data is used or stored.
- **Privacy**: generators are not trained on patient records, so there is no memorization or re-identification risk.
- **Standards**: FHIR R4 and HL7 v2.5.1 output are implemented and unit-tested, but **not yet validated** against the official FHIR validator or an external HL7 parser. Treat them as a baseline for integration testing, not as certified conformance. A CI workflow now runs the official HL7 FHIR Validator and HAPI (HL7 v2) on generated output, with negative controls; first results: HAPI accepts every generated HL7 message; the FHIR validator found 3 real defects in our output, which are being fixed. Even when everything passes, that is syntax/profile validation, not certification.
- **Self-hosting**: add TLS and authentication in front of the API; avoid logging request payloads.
- **Clinical use**: not for diagnosis or treatment decisions.

Using synthetic data may help reduce PHI exposure in test environments; confirm requirements with your compliance team.
