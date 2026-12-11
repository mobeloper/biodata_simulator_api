#!/usr/bin/env node
// Writes a diverse set of generated FHIR and HL7 v2 outputs for the external validators.
// Usage: node validation/generate-samples.js <outDir>
// Produces <outDir>/fhir/*.json and <outDir>/hl7/*.hl7 (segments separated by CR, as on the wire).
import fs from "node:fs";
import path from "node:path";
import { patientBundle, patientSearchset } from "../formatters/fhir/bundle.js";
import { capabilityStatement, generateOperationDefinition } from "../formatters/fhir/capability.js";
import { buildAdt, buildOru } from "../formatters/hl7v2/messages.js";
import { buildCohort } from "../controllers/cohort.controller.js";
import { conditions } from "../engine/conditions.js";
import { SIGNALS } from "../engine/signals/registry.js";

const out = path.resolve(process.argv[2] ?? "validation-samples");
const fhirDir = path.join(out, "fhir"), hl7Dir = path.join(out, "hl7");
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(fhirDir, { recursive: true }); fs.mkdirSync(hl7Dir, { recursive: true });

const BASE = "http://localhost:8080/fhir"; // the validator rejects example.org URLs
const writeJson = (name, obj) => fs.writeFileSync(path.join(fhirDir, `${name}.json`), JSON.stringify(obj, null, 2));
const writeHl7 = (name, er7) => fs.writeFileSync(path.join(hl7Dir, `${name}.hl7`), er7);
// Small, valid parameters per signal (sampling-rate ranges differ), to keep files small
const PARAMS = {
  ecg: { durationSec: 3, fs: 100 }, ecg12: { durationSec: 2, fs: 100 }, ppg: { durationSec: 3, fs: 50 }, hrv: { durationSec: 30 },
  bp: { durationSec: 3, fs: 50 }, cgm: { days: 1 }, resp: { durationSec: 30, fs: 10 }, spo2: { durationSec: 60, fs: 1 },
  accel: { durationSec: 3, fs: 25 }, steps: { days: 2 }, eeg: { durationSec: 2, fs: 128 },
};
const ALL = { durationSec: 5, days: 1 }; // no shared fs: each signal uses its own default
const people = [
  { seed: 1, age: 0, sex: "male" }, { seed: 2, age: 8, sex: "female" }, { seed: 3, age: 34, sex: "female" },
  { seed: 4, age: 52, sex: "male" }, { seed: 5, age: 71, sex: "female" }, { seed: 6, age: 90, sex: "male" },
];

// ---- FHIR: every condition x a person, every signal, cohort, searchset, metadata ---------------
Object.keys(conditions).forEach((c, i) => writeJson(`patient-${c}`, patientBundle({ ...people[i % people.length], condition: c, severity: ["mild", "moderate", "severe"][i % 3] }, { baseUrl: BASE })));
for (const s of Object.keys(SIGNALS)) writeJson(`signal-${s}`, patientBundle({ ...people[3], condition: s === "cgm" ? "type2_diabetes" : s === "resp" || s === "spo2" ? "sleep_apnea" : "healthy", signals: s, ...PARAMS[s] }, { baseUrl: BASE }));
writeJson("signals-all", patientBundle({ ...people[2], condition: "afib", signals: Object.keys(SIGNALS).join(","), ...ALL }, { baseUrl: BASE }));
writeJson("cohort", buildCohort({ seed: 9, n: 20, mix: "type2_diabetes:0.3,hypertension:0.3,afib:0.1", output: "fhir", signals: "ecg", ...PARAMS.ecg }, BASE).body);
writeJson("searchset", patientSearchset({ seed: 11, _count: 10, condition: "copd" }, { baseUrl: BASE }));
writeJson("capability-statement", capabilityStatement(BASE));
writeJson("operation-definition", generateOperationDefinition(BASE));

// ---- HL7 v2 ----------------------------------------------------------------------------------
for (const [i, p] of people.entries()) {
  for (const event of ["A01", "A03", "A04", "A08"]) writeHl7(`adt-${event}-${i}`, buildAdt({ ...p, event, condition: Object.keys(conditions)[(i + 1) % 11] }).er7);
  writeHl7(`oru-vitals-${i}`, buildOru({ ...p, condition: Object.keys(conditions)[(i * 2) % 11] }).er7);
}
for (const s of ["ecg", "ecg12", "ppg", "hrv", "bp", "cgm", "resp", "spo2", "accel", "steps", "eeg"]) writeHl7(`oru-${s}`, buildOru({ ...people[3], signals: s, ...PARAMS[s] }).er7);
// a cohort batch is split into its messages (HAPI parses single messages; FHS/BHS framing is checked by unit tests)
const batch = buildCohort({ seed: 5, n: 6, mix: "afib:0.5", output: "hl7", message: "oru" }).body;
batch.split("\r").filter((l) => l).reduce((msgs, l) => { if (l.startsWith("MSH|")) msgs.push([]); if (msgs.length && !/^(FHS|BHS|BTS|FTS)\|/.test(l)) msgs.at(-1).push(l); return msgs; }, [])
  .forEach((segs, i) => writeHl7(`cohort-oru-${i}`, segs.join("\r") + "\r"));

console.log(`wrote ${fs.readdirSync(fhirDir).length} FHIR and ${fs.readdirSync(hl7Dir).length} HL7 samples to ${out}`);
