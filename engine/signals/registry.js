import { generatePatient } from "../patient.js";
import { generateEcg } from "./ecg.js";
import { generateEcg12 } from "./ecg12.js";
import { generatePpg } from "./ppg.js";
import { generateHrv } from "./hrv.js";
import { generateCgm } from "./cgm.js";
import { generateSpirometry } from "./spirometry.js";
import { generateResp } from "./resp.js";
import { generateSpo2 } from "./spo2.js";
import { generateAccel } from "./accel.js";
import { generateSteps } from "./steps.js";
import { generateEeg } from "./eeg.js";
import { generateBp } from "./bp.js";

// Single entry point used by both the plain JSON endpoints and the FHIR formatter.
export const SIGNALS = {
  ecg: { gen: generateEcg, kind: "beats" }, ecg12: { gen: generateEcg12, kind: "beats" },
  ppg: { gen: generatePpg, kind: "beats" }, hrv: { gen: generateHrv, kind: "beats" },
  bp: { gen: generateBp, kind: "bp" }, cgm: { gen: generateCgm, kind: "cgm" },
  spirometry: { gen: generateSpirometry, kind: "spirometry" },
  resp: { gen: generateResp, kind: "resp" }, spo2: { gen: generateSpo2, kind: "spo2" },
  accel: { gen: generateAccel, kind: "accel" }, steps: { gen: generateSteps, kind: "steps" },
  eeg: { gen: generateEeg, kind: "eeg" },
};

const num = (v) => (v !== undefined && v !== "" ? Number(v) : undefined);
const clean = (o) => { Object.keys(o).forEach((k) => o[k] === undefined && delete o[k]); return o; };
const RATE_RHYTHMS = ["bradycardia", "tachycardia", "vtach", "afib"];
const CGM_CONDITIONS = ["healthy", "prediabetes", "type1_diabetes", "type2_diabetes"];

// Keep the default age consistent in stand-alone, FHIR and HL7 requests.
export function patientForSignals(q, seed, signals) {
  const age = num(q.age) ?? (signals.includes("spirometry") ? 40 : undefined);
  return generatePatient({ seed, age, sex: q.sex, condition: q.condition, severity: q.severity });
}

export function patientFromQuery(q, seed, name) {
  if (!(q.age || q.sex || q.condition || name === "spirometry")) return undefined;
  return patientForSignals(q, seed, [name]);
}

/** Run one signal generator. Parameters not given explicitly are derived from the patient when one exists. */
export function runSignal(name, q = {}, { seed, patient } = {}) {
  const sig = SIGNALS[name];
  if (!sig) throw new RangeError(`unknown signal: ${name}. Available: ${Object.keys(SIGNALS).join(", ")}`);
  seed ??= q.seed ?? Date.now();
  patient ??= patientFromQuery(q, seed, name);
  const rhythm = q.rhythm ?? patient?.traits.rhythm;
  const hr = num(q.hr) ?? (patient && !RATE_RHYTHMS.includes(q.rhythm) ? patient.vitals.heartRate.value : undefined);
  const common = { seed, fs: num(q.fs), durationSec: num(q.durationSec), noise: num(q.noise) };
  let opts;
  switch (sig.kind) {
    case "beats": opts = { ...common, hr, rhythm, ectopicRate: num(q.ectopicRate), lead: q.lead }; break;
    case "bp": opts = { ...common, hr, rhythm, ectopicRate: num(q.ectopicRate), sbp: num(q.sbp) ?? patient?.vitals.systolic.value, dbp: num(q.dbp) ?? patient?.vitals.diastolic.value }; break;
    case "spirometry": {
      const profile = patient.conditions[0];
      opts = { seed, ...patient.demographics, heightCm: num(q.heightCm), condition: profile?.code, severity: profile?.severity, bronchodilator: q.bronchodilator };
      break;
    }
    case "resp": opts = { ...common, rr: num(q.rr) ?? patient?.vitals.respiratoryRate.value, apneaIndex: num(q.apneaIndex) ?? patient?.traits.apneaIndex }; break;
    case "spo2": opts = { ...common, baseline: num(q.baseline) ?? (patient && Math.min(100, patient.vitals.spo2.value)), rr: num(q.rr), apneaIndex: num(q.apneaIndex) ?? patient?.traits.apneaIndex, dropoutRate: num(q.dropoutRate) }; break;
    case "accel": opts = { ...common, activity: q.activity, age: num(q.age) }; break;
    case "steps": opts = { seed, days: num(q.days), age: num(q.age), activityLevel: q.activityLevel }; break;
    case "eeg": opts = { ...common, state: q.state, age: num(q.age) }; break;
    case "cgm": opts = { seed, condition: q.cgmCondition ?? [patient?.conditions[0]?.code, q.condition].find((c) => CGM_CONDITIONS.includes(c)), days: num(q.days), intervalMin: num(q.intervalMin), noise: num(q.noise), dropoutRate: num(q.dropoutRate), fastingMgdl: num(q.fastingMgdl) }; break;
  }
  if (name === "ecg12") delete opts.lead;
  return { seed, patient, result: sig.gen(clean(opts)) };
}
