import test from "node:test";
import assert from "node:assert/strict";
import { generatePatient } from "../engine/patient.js";

test("same seed is deterministic", () => {
  assert.deepEqual(generatePatient({ seed: 7 }), generatePatient({ seed: 7 }));
});

test("healthy adult vitals are in normal ranges (cohort mean)", () => {
  const n = 500; let hr = 0, sys = 0, spo2 = 0;
  for (let i = 0; i < n; i++) {
    const p = generatePatient({ seed: i, age: 35, sex: "male" });
    hr += p.vitals.heartRate.value; sys += p.vitals.systolic.value; spo2 += p.vitals.spo2.value;
  }
  assert.ok(Math.abs(hr / n - 72) < 2); assert.ok(Math.abs(sys / n - 114) < 3); assert.ok(spo2 / n > 96.5);
});

test("hypertension raises BP; infants have higher HR than adults", () => {
  const mean = (o, f) => { let s = 0; for (let i = 0; i < 300; i++) s += f(generatePatient({ seed: i, ...o })); return s / 300; };
  const sys = (p) => p.vitals.systolic.value, hr = (p) => p.vitals.heartRate.value;
  assert.ok(mean({ age: 50, sex: "female", condition: "hypertension" }, sys) > mean({ age: 50, sex: "female" }, sys) + 15);
  assert.ok(mean({ age: 0, sex: "male" }, hr) > mean({ age: 30, sex: "male" }, hr) + 30);
});

test("afib raises mean heart rate vs healthy baseline (cohort mean)", () => {
  const mean = (o, f) => { let s = 0; for (let i = 0; i < 300; i++) s += f(generatePatient({ seed: i, ...o })); return s / 300; };
  const hr = (p) => p.vitals.heartRate.value;
  assert.ok(mean({ age: 50, sex: "female", condition: "afib" }, hr) > mean({ age: 50, sex: "female" }, hr) + 15);
});

test("rejects invalid input", () => {
  assert.throws(() => generatePatient({ condition: "nope" }), RangeError);
  assert.throws(() => generatePatient({ age: 200 }), RangeError);
});
