import { createRng } from "./rng.js";
import { generatePatient } from "./patient.js";
import { conditions, SEVERITY } from "./conditions.js";

export const MAX_COHORT = 50000;

/** "type2_diabetes:0.2,hypertension:0.3" -> { type2_diabetes: 0.2, hypertension: 0.3 } */
export function parseMix(v) {
  if (!v) return {};
  if (typeof v === "object") return v;
  return Object.fromEntries(String(v).split(",").filter(Boolean).map((p) => {
    const [name, frac] = p.split(":");
    return [name.trim(), Number(frac)];
  }));
}

export function validateCohort({ n, ageMin, ageMax, femalePct, mix, severity }) {
  if (!Number.isInteger(n) || n < 1 || n > MAX_COHORT) throw new RangeError(`n must be an integer 1-${MAX_COHORT}`);
  if (!(ageMin >= 0 && ageMax <= 120 && ageMin <= ageMax)) throw new RangeError("need 0 <= ageMin <= ageMax <= 120");
  if (!(femalePct >= 0 && femalePct <= 100)) throw new RangeError("femalePct must be 0-100");
  let total = 0;
  for (const [name, frac] of Object.entries(mix)) {
    if (!conditions[name]) throw new RangeError(`unknown condition in mix: ${name}`);
    if (!(frac >= 0 && frac <= 1)) throw new RangeError(`mix fraction for ${name} must be 0-1`);
    total += frac;
  }
  if (total > 1 + 1e-9) throw new RangeError("mix fractions must sum to at most 1 (the rest are healthy)");
  if (severity !== undefined && !SEVERITY[severity]) throw new RangeError(`severity must be one of ${Object.keys(SEVERITY).join("|")}`);
}

/**
 * Deterministic synthetic cohort. Patient i gets seed `${seed}-${i}`, so the same cohort seed always yields the
 * same patients, and a larger n extends a smaller cohort rather than reshuffling it.
 */
export function* cohortPatients({ seed = 1, n = 100, ageMin = 0, ageMax = 95, femalePct = 50, mix = {}, severity } = {}) {
  validateCohort({ n, ageMin, ageMax, femalePct, mix, severity });
  const entries = Object.entries(mix);
  for (let i = 0; i < n; i++) {
    const rng = createRng(`${seed}:cohort:${i}`);
    const sex = rng.next() * 100 < femalePct ? "female" : "male";
    const age = rng.int(ageMin, ageMax);
    let u = rng.next(), condition = "healthy";
    for (const [name, frac] of entries) { if (u < frac) { condition = name; break; } u -= frac; }
    const r = rng.next();
    const sev = severity ?? (r < 0.5 ? "mild" : r < 0.85 ? "moderate" : "severe");
    yield generatePatient({ seed: `${seed}-${i}`, age, sex, condition, severity: sev });
  }
}
