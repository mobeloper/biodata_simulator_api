import test from "node:test";
import assert from "node:assert/strict";
import { generatePatient } from "../engine/patient.js";

const mean = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0) / arr.length;

// Source: AASM / Peppard et al. (NEJM 2000) — OSA associated with elevated BP and mild resting desaturation/HR increase.
test("sleep_apnea profile shifts SpO2 down and BP/HR up (cohort mean)", () => {
  const healthy = Array.from({ length: 30 }, (_, i) => generatePatient({ seed: i + 1, age: 45, sex: "male", condition: "healthy" }));
  const apnea = Array.from({ length: 30 }, (_, i) => generatePatient({ seed: i + 1, age: 45, sex: "male", condition: "sleep_apnea" }));

  assert.equal(apnea[0].conditions[0].icd10, "G47.33");
  assert.ok(mean(apnea, (p) => p.vitals.spo2.value) < mean(healthy, (p) => p.vitals.spo2.value));
  assert.ok(mean(apnea, (p) => p.vitals.systolic.value) > mean(healthy, (p) => p.vitals.systolic.value) + 4);
  assert.ok(mean(apnea, (p) => p.vitals.heartRate.value) > mean(healthy, (p) => p.vitals.heartRate.value));
});

// Source: ACC/AHA AFib guideline — AFib typically presents with elevated resting heart rate and afib rhythm trait.
test("afib profile shifts heartRate up and sets afib rhythm trait (cohort mean)", () => {
  const healthy = Array.from({ length: 30 }, (_, i) => generatePatient({ seed: i + 1, age: 65, sex: "female", condition: "healthy" }));
  const afib = Array.from({ length: 30 }, (_, i) => generatePatient({ seed: i + 1, age: 65, sex: "female", condition: "afib" }));

  assert.equal(afib[0].conditions[0].icd10, "I48.91");
  assert.equal(afib[0].conditions[0].snomed, "49436004");
  assert.equal(afib[0].traits.rhythm, "afib");
  assert.ok(mean(afib, (p) => p.vitals.heartRate.value) > mean(healthy, (p) => p.vitals.heartRate.value) + 15);
});
