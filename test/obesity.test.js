import test from "node:test";
import assert from "node:assert/strict";
import { generatePatient } from "../engine/patient.js";

test("patient demographics include heightCm, weightKg, and bmi", () => {
  const p = generatePatient({ seed: 42, age: 35, sex: "male" });
  assert.ok(p.demographics.heightCm > 100);
  assert.ok(p.demographics.weightKg > 30);
  assert.ok(p.demographics.bmi > 13 && p.demographics.bmi < 60);
});

test("obesity profile raises BMI, BP, and fasting glucose (cohort mean)", () => {
  const mean = (arr, fn) => arr.reduce((s, x) => s + fn(x), 0) / arr.length;
  const healthy = Array.from({ length: 30 }, (_, i) => generatePatient({ seed: i + 1, age: 40, sex: "female", condition: "healthy" }));
  const obese = Array.from({ length: 30 }, (_, i) => generatePatient({ seed: i + 1, age: 40, sex: "female", condition: "obesity" }));

  assert.ok(mean(obese, (p) => p.demographics.bmi) > mean(healthy, (p) => p.demographics.bmi) + 7);
  assert.ok(mean(obese, (p) => p.vitals.systolic.value) > mean(healthy, (p) => p.vitals.systolic.value) + 6);
  assert.ok(mean(obese, (p) => p.vitals.glucoseFasting.value) > mean(healthy, (p) => p.vitals.glucoseFasting.value) + 10);
});
