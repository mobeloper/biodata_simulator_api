# Compliance notes

**This project is not certified** by HIPAA, HITRUST, HL7 or any other body. Certification applies to organizations and systems, not to a data generator.

- **PHI**: all records are generated from parametric models and flagged `synthetic: true`. No real patient data is used or stored.
- **Privacy**: generators are not trained on patient records, so there is no memorization or re-identification risk.
- **Standards**: FHIR R4 and HL7 v2 output are planned; conformance will be validated in CI once implemented.
- **Self-hosting**: add TLS and authentication in front of the API; avoid logging request payloads.
- **Clinical use**: not for diagnosis or treatment decisions.

Using synthetic data may help reduce PHI exposure in test environments; confirm requirements with your compliance team.
