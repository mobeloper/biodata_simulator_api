import { createRng } from "../rng.js";
import { generateBeats, validateBeatParams } from "./beats.js";

// Photoplethysmogram derived from the same beats as the ECG: each pulse arrives after a
// pulse transit time (~0.2 s) with a systolic peak and a dicrotic wave. Ectopic beats and
// AFib produce weaker pulses (reduced stroke volume).
export function generatePpg({
  seed = 1, hr, fs = 100, durationSec = 10, rhythm = "sinus",
  noise = 0.01, ectopicRate, ptt = 0.2, respModulation = 0.05,
} = {}) {
  if (!(fs >= 25 && fs <= 500)) throw new RangeError("fs must be 25-500");
  if (!(durationSec > 0 && durationSec <= 60)) throw new RangeError("durationSec must be >0 and <=60");
  const { hr: nominalHr, beats } = generateBeats({ seed, hr, durationSec, rhythm, ectopicRate });
  validateBeatParams({ hr: nominalHr, durationSec, rhythm });

  const rng = createRng(`${seed}:ppg`);
  const n = Math.round(fs * durationSec);
  const out = new Float64Array(n);
  const peaks = [];
  const meanRR = 60 / nominalHr;

  for (const b of beats) {
    const strength = b.type === "pvc" ? 0.5 : b.type === "pac" ? 0.8 : b.type === "vt" ? 0.6
      : rhythm === "afib" ? Math.min(1.2, Math.max(0.5, b.rr / meanRR)) : 1;
    const amp = strength * (1 + rng.normal(0, 0.03));
    const ts = b.t + ptt;
    for (const [off, a, w] of [[0, 1.0, 0.07], [0.22, 0.35, 0.09]]) { // systolic peak, dicrotic wave
      const c = ts + off;
      const lo = Math.max(0, Math.floor((c - 4 * w) * fs));
      const hi = Math.min(n - 1, Math.ceil((c + 4 * w) * fs));
      for (let k = lo; k <= hi; k++) {
        const x = (k / fs - c) / w;
        out[k] += a * amp * Math.exp(-0.5 * x * x);
      }
    }
    const idx = Math.round(ts * fs);
    if (idx < n) peaks.push(idx);
  }
  const phase = rng.next() * 2 * Math.PI;
  for (let k = 0; k < n; k++) {
    const sec = k / fs;
    const v = out[k] * (1 + respModulation * Math.sin(2 * Math.PI * 0.25 * sec + phase))
      + 0.05 * Math.sin(2 * Math.PI * 0.25 * sec + phase) + rng.normal(0, noise);
    out[k] = Math.round(v * 1e4) / 1e4;
  }
  return { synthetic: true, seed, rhythm, unit: "a.u.", fs, durationSec, nominalHr, labels: { systolicPeaks: peaks }, samples: Array.from(out) };
}
