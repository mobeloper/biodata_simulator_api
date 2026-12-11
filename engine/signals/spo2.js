import { createRng } from "../rng.js";
import { generateBreathing } from "./breathing.js";

// SpO2 time series (default 1 Hz, integer % like a pulse oximeter) derived from the same
// apnea events as the respiration signal: desaturation begins ~15 s after apnea onset, nadir 4-10 points.
export function generateSpo2({ seed = 1, baseline = 97, fs = 1, durationSec = 300, rr = 15, apneaIndex = 0, noise = 0.3, dropoutRate = 0 } = {}) {
  if (!(baseline >= 70 && baseline <= 100)) throw new RangeError("baseline must be 70-100");
  if (!(fs > 0 && fs <= 10)) throw new RangeError("fs must be >0 and <=10");
  const { apneas } = generateBreathing({ seed, rr, durationSec, apneaIndex });
  const rng = createRng(`${seed}:spo2`);
  const depths = apneas.map(() => rng.bounded(6, 2, 3, 12));
  const n = Math.round(fs * durationSec);
  const out = new Array(n);
  let drift = 0;
  for (let k = 0; k < n; k++) {
    const t = k / fs;
    let drop = 0;
    apneas.forEach((a, i) => {
      const onset = a.start + 15, nadir = a.end + 10, end = nadir + 25;
      if (t >= onset && t < nadir) drop = Math.max(drop, depths[i] * ((t - onset) / (nadir - onset)));
      else if (t >= nadir && t < end) drop = Math.max(drop, depths[i] * (1 - (t - nadir) / (end - nadir)));
    });
    drift = 0.98 * drift + rng.normal(0, noise * 0.2);
    const v = Math.min(100, Math.max(50, baseline - drop + drift + rng.normal(0, noise)));
    out[k] = rng.next() < dropoutRate ? null : Math.round(v);
  }
  const vals = out.filter((v) => v !== null);
  return {
    synthetic: true, seed, unit: "%", fs, durationSec, baseline,
    labels: { apneaEvents: apneas },
    metrics: { meanPct: Math.round((10 * vals.reduce((s, v) => s + v, 0)) / (vals.length || 1)) / 10, minPct: Math.min(...vals), t90Pct: Math.round((1000 * vals.filter((v) => v < 90).length) / (vals.length || 1)) / 10 },
    samples: out,
  };
}
