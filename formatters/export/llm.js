import { conditions } from "../../engine/conditions.js";

// LLM/agent-oriented JSONL styles for patient rows. Everything is derived from the row, so output is deterministic.
export const STYLES = ["records", "text", "chat"];
const RHYTHM = { sinus: "sinus rhythm", afib: "atrial fibrillation", bradycardia: "sinus bradycardia", tachycardia: "sinus tachycardia", vtach: "ventricular tachycardia", pvc: "sinus rhythm with PVCs", pac: "sinus rhythm with PACs" };
const CONDITION_CODES = Object.keys(conditions);

const vitalsLine = (r) =>
  `heart rate ${r.heart_rate_bpm} bpm, respiratory rate ${r.respiratory_rate_per_min} breaths/min, blood pressure ${r.systolic_mmhg}/${r.diastolic_mmhg} mmHg, SpO2 ${r.spo2_pct}%, temperature ${r.temperature_c} C`;
const labsLine = (r) => `fasting glucose ${r.fasting_glucose_mgdl} mg/dL, HbA1c ${r.hba1c_pct}%`;
const extras = (r) => [r.rhythm && `Rhythm: ${RHYTHM[r.rhythm] ?? r.rhythm}.`, r.apnea_index != null && `Apnea-hypopnea index: ${r.apnea_index} events/hour.`].filter(Boolean).join(" ");

/** Clinical-style narrative for retrieval/embedding/pretraining. Never includes the label wording as a question. */
export function narrative(r) {
  const label = r.condition === "healthy" ? "no known chronic condition" : `${conditions[r.condition]?.label ?? r.condition} (ICD-10 ${r.condition_icd10}, ${r.severity})`;
  return `Synthetic patient ${r.patient_id}: ${r.age}-year-old ${r.sex} with ${label}. Vitals: ${vitalsLine(r)}. Labs: ${labsLine(r)}. ${extras(r)} This record is synthetic and not a real person.`.replace(/\s+/g, " ").trim();
}

export const textRecord = (r) => ({ id: r.patient_id, text: narrative(r), metadata: r });

const SYSTEM = "You are a clinical decision-support model under evaluation. All patients are synthetic test data. Reply with a single JSON object and nothing else.";

/** Chat-format supervised example: observations in, ground-truth condition out (OpenAI-style `messages`). */
export function chatRecord(r) {
  const user = `Patient: ${r.age}-year-old ${r.sex}. Vitals: ${vitalsLine(r)}. Labs: ${labsLine(r)}. ${extras(r)} `.replace(/\s+/g, " ").trim()
    + `\nChoose the most likely condition from: ${CONDITION_CODES.join(", ")}. Answer as {"condition": <code>, "icd10": <code or null>, "severity": <mild|moderate|severe|null>}.`;
  return {
    messages: [
      { role: "system", content: SYSTEM },
      { role: "user", content: user },
      { role: "assistant", content: JSON.stringify({ condition: r.condition, icd10: r.condition_icd10 ?? null, severity: r.severity ?? null }) },
    ],
    metadata: { patient_id: r.patient_id, synthetic: true },
  };
}

export const STYLE_FN = { text: textRecord, chat: chatRecord };
