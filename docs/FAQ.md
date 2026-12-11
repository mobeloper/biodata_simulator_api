# FAQ

**How do I generate synthetic patient data without PHI?**
Run this API and call `GET /v1/patients?seed=1&age=60&sex=female&condition=type2_diabetes`. Output is generated from parametric models, never from real records.

**Is the output reproducible?**
Yes. The same `seed` and parameters always return the same result.

**Which conditions are supported?**
Healthy, hypertension, type 1/type 2 diabetes, COPD, asthma, heart failure, fever, sepsis, with `mild|moderate|severe` severity. More are welcome via PR.

**Does it support FHIR and HL7?**
Not yet. FHIR R4 and HL7 v2 output are the next roadmap items after time-series signals.

**Is it HIPAA/HITRUST compliant?**
The project is not certified. Because no real patient data is involved it is suited to testing workflows that must avoid PHI. See [compliance.md](compliance.md).

**Can I use it for clinical decisions?**
No. Values are simulation approximations.

**What license?**
AGPL-3.0-or-later.
