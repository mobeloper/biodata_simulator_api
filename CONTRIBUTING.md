# Contributing

Thanks for helping build an open-source synthetic healthcare data generator! All skill levels welcome — clinicians, data scientists, backend and standards (FHIR/HL7) people.

## Ways to help
- **Clinical review**: check reference ranges in `engine/reference.js` and condition shifts in `engine/conditions.js`; cite sources in your PR.
- **Add a condition**: see [docs/adding-a-condition.md](docs/adding-a-condition.md).
- **Signals**: ECG, PPG, HRV, BP, CGM, respiration, SpO2, accelerometer and EEG generators exist in `engine/signals/`; improvements to realism, new rhythms or morphologies, multi-channel EEG, gyroscope/GPS and temperature are welcome.
- **Standards**: FHIR R4 and HL7 v2 output exist in `formatters/`; help is wanted to validate them with the official tools, add resource types (Encounter, MedicationStatement, DiagnosticReport, Device) and standard codes for waveforms.
- **Docs, tests, bug reports.** Look for issues labeled `good first issue`.

## Validating FHIR/HL7 changes
If you touch `formatters/fhir/` or `formatters/hl7v2/`, run `bash validation/run.sh all` (needs Java 17+ and Maven; see the README). CI runs the same checks.

## Setup
```bash
npm install
cp .env.sample .env
npm test          # node:test, files in test/*.test.js
npm start
```

## Ground rules
1. **Never commit real patient data or secrets.** All data must be synthetic.
2. **Determinism**: generators take a seed and must return identical output for identical input. Use `engine/rng.js`, never `Math.random()`.
3. **Physiologic bounds**: clamp outputs to plausible limits and add tests (cohort means, bounds).
4. Cite sources for clinical values. Reference data is for simulation, not clinical use.
5. Keep PRs focused; include tests and update docs.

By contributing you agree your work is licensed under AGPL-3.0-or-later. Please follow the [Code of Conduct](CODE_OF_CONDUCT.md).
