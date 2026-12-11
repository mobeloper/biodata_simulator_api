# Contributing

Thanks for helping build an open-source synthetic healthcare data generator! All skill levels welcome — clinicians, data scientists, backend and standards (FHIR/HL7) people.

## Find something to work on
The roadmap is the GitHub issue tracker; [ROADMAP.md](ROADMAP.md) shows it by milestone and is regenerated from GitHub (`npm run sync:roadmap`).
- New to the project: [good first issue](https://github.com/mobeloper/biodata_simulator_api/issues?q=is%3Aopen+label%3A%22good+first+issue%22) (beginner-sized, with acceptance criteria and code pointers).
- Anything else: [help wanted](https://github.com/mobeloper/biodata_simulator_api/issues?q=is%3Aopen+label%3A%22help+wanted%22). Labels: area (`fhir`, `hl7`, `signals`, `engine`, `export`, `mcp`, ...), `difficulty: beginner|intermediate|advanced`, `epic` (large; start with a design discussion), `clinical-review` (needs a clinician or biomedical engineer).
- Comment on the issue to claim it before you start, so two people do not do the same work, and link your PR with `Closes #N`.
- Our own validators found real bugs in the generated FHIR (milestone **v0.2**): fixing those is the most valuable first contribution.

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
