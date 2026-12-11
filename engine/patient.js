import { createRng } from "./rng.js";
import { reference } from "./reference.js";
import { conditions, SEVERITY } from "./conditions.js";

const LIMITS = {
  heartRate: [30, 220], respiratoryRate: [6, 60], systolic: [60, 260], diastolic: [30, 150],
  spo2: [70, 100], temperature: [34, 41.5], glucoseFasting: [40, 600], hba1c: [3.5, 15],
};

export function generatePatient({ seed = 1, age, sex, condition = "healthy", severity = "moderate" } = {}) {
  if (!conditions[condition]) throw new RangeError(`unknown condition: ${condition}`);
  if (!SEVERITY[severity]) throw new RangeError(`unknown severity: ${severity}`);
  const rng = createRng(`${seed}:patient`);
  sex = sex ?? rng.pick(["female", "male"]);
  if (!["female", "male"].includes(sex)) throw new RangeError("sex must be female|male");
  age = age ?? rng.int(0, 95);
  if (!(age >= 0 && age <= 120)) throw new RangeError("age must be 0-120");

  const ref = reference({ age, sex });
  const shifts = conditions[condition].shifts;
  const k = SEVERITY[severity];
  // Latent traits create realistic correlation between vitals (e.g. fitness, stress).
  const stress = rng.normal(0, 1);
  const vitals = {};
  for (const [name, r] of Object.entries(ref)) {
    const latent = name === "heartRate" || name === "systolic" || name === "diastolic" ? 0.3 * stress * r.sd : 0;
    const [lo, hi] = LIMITS[name];
    const value = rng.bounded(r.mean + (shifts[name] ?? 0) * k + latent, r.sd * 0.8, lo, hi);
    vitals[name] = { value: Math.round(value * 10) / 10, unit: r.unit, loinc: r.loinc };
  }
  const c = conditions[condition];
  const baseHeight = age < 18 ? 50 + age * 6.5 : (sex === "female" ? 162 : 175);
  const heightCm = Math.round(rng.bounded(baseHeight, age < 18 ? 4 : 6.5, 45, 210) * 10) / 10;
  const baseBmi = (age < 18 ? 16 + age * 0.3 : 23.5) + (condition === "obesity" ? 10 * k : 0);
  const bmi = Math.round(rng.bounded(baseBmi, 2.5, 13, 60) * 10) / 10;
  const weightKg = Math.round(bmi * (heightCm / 100) ** 2 * 10) / 10;
  return {
    id: `synthetic-${createRng(`${seed}:id`).int(1e8, 9e8)}`,
    synthetic: true,
    seed,
    demographics: { age, sex, heightCm, weightKg, bmi },
    conditions: condition === "healthy" ? [] : [{ code: condition, label: c.label, icd10: c.icd10, snomed: c.snomed, severity }],
    vitals,
    traits: scaleTraits(c.traits, k),
  };
}

// Condition traits drive signal generators (rhythm, apnea index); numeric traits scale with severity.
function scaleTraits(traits = {}, k) {
  return Object.fromEntries(Object.entries(traits).map(([n, v]) => [n, typeof v === "number" ? Math.round(v * k * 10) / 10 : v]));
}
