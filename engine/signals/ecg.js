import { createRng } from "../rng.js";
import { generateBeats, validateBeatParams, RHYTHMS } from "./beats.js";

export { RHYTHMS };

// Gaussian-sum beat morphologies: [offset s from R, amplitude mV, width s]
const NORMAL = { P: [-0.16, 0.12, 0.025], Q: [-0.03, -0.12, 0.010], R: [0, 1.0, 0.011], S: [0.03, -0.25, 0.010], T: [0.26, 0.30, 0.055] };
const MORPH = {
  normal: NORMAL,
  pac: { ...NORMAL, P: [-0.12, 0.07, 0.03] },                                   // early, abnormal P
  pvc: { R: [0, 1.3, 0.035], S: [0.07, -0.55, 0.04], T: [0.32, -0.40, 0.07] },  // wide QRS, no P, inverted T
  vt: { R: [0, 1.1, 0.05], S: [0.11, -0.6, 0.06] },                             // wide sine-like complexes
};

// Per-lead amplitude multipliers for each wave (illustrative frontal/precordial projections).
export const LEAD_GAINS = {
  I:   { P: 0.7, Q: 1.0, R: 0.7, S: 0.5, T: 0.6 },
  II:  { P: 1.0, Q: 0.8, R: 1.0, S: 0.6, T: 1.0 },
  III: { P: 0.3, Q: 0.5, R: 0.4, S: 0.8, T: 0.3 },
  aVR: { P: -0.8, Q: -0.7, R: -0.7, S: -0.5, T: -0.8 },
  aVL: { P: 0.3, Q: 0.5, R: 0.4, S: 0.5, T: 0.2 },
  aVF: { P: 0.7, Q: 0.7, R: 0.7, S: 0.7, T: 0.7 },
  V1:  { P: 0.4, Q: 0.0, R: 0.25, S: 3.0, T: -0.2 },
  V2:  { P: 0.5, Q: 0.0, R: 0.5, S: 2.2, T: 0.7 },
  V3:  { P: 0.6, Q: 0.3, R: 0.9, S: 1.4, T: 1.1 },
  V4:  { P: 0.6, Q: 0.6, R: 1.3, S: 0.8, T: 1.1 },
  V5:  { P: 0.6, Q: 1.0, R: 1.2, S: 0.4, T: 0.9 },
  V6:  { P: 0.5, Q: 1.0, R: 1.0, S: 0.2, T: 0.7 },
};
export const LEADS = Object.keys(LEAD_GAINS);

export function generateEcg({
  seed = 1, hr, fs = 250, durationSec = 10, rhythm = "sinus",
  noise = 0.02, baselineWander = 0.05, powerline = 0, ectopicRate, lead,
} = {}) {
  if (!(fs >= 50 && fs <= 1000)) throw new RangeError("fs must be 50-1000");
  if (!(durationSec > 0 && durationSec <= 60)) throw new RangeError("durationSec must be >0 and <=60");
  const { hr: nominalHr, beats } = generateBeats({ seed, hr, durationSec, rhythm, ectopicRate });
  validateBeatParams({ hr: nominalHr, durationSec, rhythm });

  if (lead !== undefined && !LEAD_GAINS[lead]) throw new RangeError(`lead must be one of ${LEADS.join("|")}`);
  const gains = LEAD_GAINS[lead] ?? { P: 1, Q: 1, R: 1, S: 1, T: 1 };
  // beat-level jitter/phase are lead-independent so all leads of one recording stay coherent
  const rng = createRng(`${seed}:ecg:amp`);
  const nrng = createRng(`${seed}:ecg:noise:${lead ?? "single"}`);
  const n = Math.round(fs * durationSec);
  const samples = new Float64Array(n);
  const rPeaks = [];
  const beatTypes = [];

  for (const b of beats) {
    const qtScale = Math.sqrt(Math.min(1.5, Math.max(0.5, b.rr))); // QT shortens as HR rises
    const amp = 1 + rng.normal(0, 0.03);
    const morph = MORPH[b.type];
    for (const [name, [off, a, w]] of Object.entries(morph)) {
      if (name === "P" && rhythm === "afib") continue;
      const c = b.t + off * (name === "T" ? qtScale : 1);
      const lo = Math.max(0, Math.floor((c - 4 * w) * fs));
      const hi = Math.min(n - 1, Math.ceil((c + 4 * w) * fs));
      for (let k = lo; k <= hi; k++) {
        const x = (k / fs - c) / w;
        samples[k] += a * (gains[name] ?? 1) * amp * Math.exp(-0.5 * x * x);
      }
    }
    const idx = Math.round(b.t * fs);
    if (idx >= 0 && idx < n) { rPeaks.push(idx); beatTypes.push(b.type); }
  }

  const phase = rng.next() * 2 * Math.PI;
  for (let k = 0; k < n; k++) {
    const sec = k / fs;
    let v = samples[k] + baselineWander * Math.sin(2 * Math.PI * 0.2 * sec + phase);
    if (rhythm === "afib") v += 0.03 * Math.sin(2 * Math.PI * 6 * sec + phase) * (0.5 + nrng.next());
    if (powerline) v += powerline * Math.sin(2 * Math.PI * 60 * sec);
    samples[k] = Math.round((v + nrng.normal(0, noise)) * 1e4) / 1e4;
  }

  return {
    synthetic: true, seed, rhythm, lead, unit: "mV", fs, durationSec, nominalHr,
    labels: { rPeaks, beatTypes }, samples: Array.from(samples),
  };
}
