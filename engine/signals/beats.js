import { createRng } from "../rng.js";

// Shared beat-time generator: ECG, PPG and HRV are all derived from the same beats
// (same seed + hr + rhythm => identical beat times across signals).
export const RHYTHMS = ["sinus", "bradycardia", "tachycardia", "afib", "vtach", "pvc", "pac"];
const DEFAULT_HR = { sinus: 72, bradycardia: 45, tachycardia: 130, afib: 95, vtach: 170, pvc: 72, pac: 72 };
const ECTOPIC = { pvc: { coupling: 0.6, compensatory: true }, pac: { coupling: 0.7, compensatory: false } };

export function validateBeatParams({ hr, durationSec, rhythm }) {
  if (!RHYTHMS.includes(rhythm)) throw new RangeError(`rhythm must be one of ${RHYTHMS.join("|")}`);
  if (!(hr >= 30 && hr <= 250)) throw new RangeError("hr must be 30-250");
  if (!(durationSec > 0 && durationSec <= 300)) throw new RangeError("durationSec must be >0 and <=300");
}

/** @returns {{hr:number, beats:{t:number, type:"normal"|"pvc"|"pac"|"vt", rr:number}[]}} rr = interval to next beat (s) */
export function generateBeats({ seed = 1, hr, durationSec = 10, rhythm = "sinus", ectopicRate = 0.12 } = {}) {
  hr = hr ?? DEFAULT_HR[rhythm];
  validateBeatParams({ hr, durationSec, rhythm });
  const rng = createRng(`${seed}:beats`);
  const meanRR = 60 / hr;
  const ect = ECTOPIC[rhythm];
  const beats = [];
  let t = rng.next() * meanRR;
  let type = rhythm === "vtach" ? "vt" : "normal";
  while (t < durationSec + 2) {
    const baseRR = rhythm === "afib" ? meanRR * Math.exp(rng.normal(0, 0.25))
      : rhythm === "vtach" ? meanRR * (1 + rng.normal(0, 0.02))
      : meanRR * (1 + 0.05 * Math.sin(2 * Math.PI * 0.25 * t) + rng.normal(0, 0.015)); // respiratory sinus arrhythmia
    let rr = Math.max(0.2, baseRR);
    let next = type === "vt" ? "vt" : "normal";
    if (ect && type === "normal" && rng.next() < ectopicRate) {
      next = rhythm; // ectopic beat arrives early
      rr = ect.coupling * rr;
    } else if (ect && type !== "normal") {
      rr = ect.compensatory ? (2 - ect.coupling) * baseRR : baseRR; // pause after ectopic
    }
    beats.push({ t, type, rr });
    t += rr;
    type = next;
  }
  return { hr, beats };
}
