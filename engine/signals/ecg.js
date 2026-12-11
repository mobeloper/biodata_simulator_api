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

export function generateEcg({
  seed = 1, hr, fs = 250, durationSec = 10, rhythm = "sinus",
  noise = 0.02, baselineWander = 0.05, powerline = 0, ectopicRate,
} = {}) {
  if (!(fs >= 50 && fs <= 1000)) throw new RangeError("fs must be 50-1000");
  if (!(durationSec > 0 && durationSec <= 60)) throw new RangeError("durationSec must be >0 and <=60");
  const { hr: nominalHr, beats } = generateBeats({ seed, hr, durationSec, rhythm, ectopicRate });
  validateBeatParams({ hr: nominalHr, durationSec, rhythm });

  const rng = createRng(`${seed}:ecg`);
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
        samples[k] += a * amp * Math.exp(-0.5 * x * x);
      }
    }
    const idx = Math.round(b.t * fs);
    if (idx >= 0 && idx < n) { rPeaks.push(idx); beatTypes.push(b.type); }
  }

  const phase = rng.next() * 2 * Math.PI;
  for (let k = 0; k < n; k++) {
    const sec = k / fs;
    let v = samples[k] + baselineWander * Math.sin(2 * Math.PI * 0.2 * sec + phase);
    if (rhythm === "afib") v += 0.03 * Math.sin(2 * Math.PI * 6 * sec + phase) * (0.5 + rng.next());
    if (powerline) v += powerline * Math.sin(2 * Math.PI * 60 * sec);
    samples[k] = Math.round((v + rng.normal(0, noise)) * 1e4) / 1e4;
  }

  return {
    synthetic: true, seed, rhythm, unit: "mV", fs, durationSec, nominalHr,
    labels: { rPeaks, beatTypes }, samples: Array.from(samples),
  };
}
