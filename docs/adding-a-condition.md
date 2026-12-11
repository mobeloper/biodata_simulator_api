# Adding a condition

1. Open `engine/conditions.js` and add an entry:
   ```js
   afib: { label: "Atrial fibrillation", icd10: "I48.91", snomed: "49436004",
     shifts: { heartRate: 35, systolic: 4 } },
   ```
   `shifts` are additive changes to the age/sex reference mean (units match `engine/reference.js`). They are scaled by severity (mild 0.5, moderate 1, severe 1.6).
2. If the condition needs a vital not yet modeled, add it to `engine/reference.js` and to `LIMITS` in `engine/patient.js`.
3. Add a test in `test/engine.test.js` comparing cohort means against the healthy baseline.
4. Cite a clinical source in the PR description.
5. Run `npm test`.
