import { createRng } from "../rng.js";
import { generateBreathing } from "./breathing.js";

// Respiration effort/flow waveform: one raised-cosine breath per entry; flat during apnea.
export function generateResp({ seed = 1, rr = 15, fs = 25, durationSec = 60, apneaIndex = 0, noise = 0.02 } = {}) {
  if (!(fs >= 5 && fs <= 200)) throw new RangeError("fs must be 5-200");
  const { breaths, apneas } = generateBreathing({ seed, rr, durationSec, apneaIndex });
  const rng = createRng(`${seed}:resp`);
  const n = Math.round(fs * durationSec);
  const out = new Float64Array(n);
  for (const b of breaths) {
    const lo = Math.max(0, Math.floor(b.t * fs));
    const hi = Math.min(n - 1, Math.floor((b.t + b.period) * fs));
    for (let k = lo; k <= hi; k++) {
      const ph = (k / fs - b.t) / b.period; // 0..1
      out[k] += b.depth * 0.5 * (1 - Math.cos(2 * Math.PI * ph)) ;
    }
  }
  for (let k = 0; k < n; k++) out[k] = Math.round((out[k] + rng.normal(0, noise)) * 1e4) / 1e4;
  return {
    synthetic: true, seed, unit: "a.u.", fs, durationSec, nominalRr: rr,
    labels: { breathStarts: breaths.filter((b) => b.t < durationSec).map((b) => Math.round(b.t * 1000) / 1000), apneaEvents: apneas },
    samples: Array.from(out),
  };
}
