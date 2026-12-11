import { createRng } from "../rng.js";

// Gaussian-sum beat model (P, Q, R, S, T): [offset s from R, amplitude mV, width s]
const WAVES = {
  P: [-0.16, 0.12, 0.025],
  Q: [-0.03, -0.12, 0.010],
  R: [0, 1.0, 0.011],
  S: [0.03, -0.25, 0.010],
  T: [0.26, 0.30, 0.055],
};

export const RHYTHMS = ["sinus", "afib"];

export function generateEcg({
  seed = 1, hr = 72, fs = 250, durationSec = 10, rhythm = "sinus",
  noise = 0.02, baselineWander = 0.05, powerline = 0,
} = {}) {
  if (!RHYTHMS.includes(rhythm)) throw new RangeError(`rhythm must be one of ${RHYTHMS.join("|")}`);
  if (!(hr >= 30 && hr <= 220)) throw new RangeError("hr must be 30-220");
  if (!(fs >= 50 && fs <= 1000)) throw new RangeError("fs must be 50-1000");
  if (!(durationSec > 0 && durationSec <= 60)) throw new RangeError("durationSec must be >0 and <=60");

  const rng = createRng(`${seed}:ecg`);
  const n = Math.round(fs * durationSec);
  const samples = new Float64Array(n);
  const meanRR = 60 / hr;

  // Beat times (R peaks). Sinus: respiratory sinus arrhythmia + small jitter.
  // AFib: irregularly irregular RR (high variance), no P wave.
  const beats = [];
  let t = rng.next() * meanRR;
  const respHz = 0.25;
  while (t < durationSec + 1) {
    beats.push(t);
    const rr = rhythm === "afib"
      ? meanRR * Math.exp(rng.normal(0, 0.25))
      : meanRR * (1 + 0.05 * Math.sin(2 * Math.PI * respHz * t) + rng.normal(0, 0.015));
    t += Math.max(0.25, rr);
  }

  const rPeaks = [];
  beats.forEach((tr, i) => {
    const rr = (beats[i + 1] ?? tr + meanRR) - tr;
    const qtScale = Math.sqrt(Math.min(1.5, Math.max(0.5, rr))); // QT shortens as HR rises
    const ampJitter = 1 + rng.normal(0, 0.03);
    for (const [name, [off, amp, w]] of Object.entries(WAVES)) {
      if (name === "P" && rhythm === "afib") continue;
      const c = tr + off * (name === "T" ? qtScale : 1);
      const sd = w;
      const lo = Math.max(0, Math.floor((c - 4 * sd) * fs));
      const hi = Math.min(n - 1, Math.ceil((c + 4 * sd) * fs));
      for (let k = lo; k <= hi; k++) {
        const x = (k / fs - c) / sd;
        samples[k] += amp * ampJitter * Math.exp(-0.5 * x * x);
      }
    }
    const idx = Math.round(tr * fs);
    if (idx >= 0 && idx < n) rPeaks.push(idx);
  });

  const phase = rng.next() * 2 * Math.PI;
  for (let k = 0; k < n; k++) {
    const sec = k / fs;
    let v = samples[k];
    v += baselineWander * Math.sin(2 * Math.PI * 0.2 * sec + phase);
    if (rhythm === "afib") v += 0.03 * Math.sin(2 * Math.PI * 6 * sec + phase) * (0.5 + rng.next());
    if (powerline) v += powerline * Math.sin(2 * Math.PI * 60 * sec);
    v += rng.normal(0, noise);
    samples[k] = Math.round(v * 1e4) / 1e4;
  }

  return {
    synthetic: true, seed, rhythm, unit: "mV", fs, durationSec,
    nominalHr: hr, labels: { rPeaks }, samples: Array.from(samples),
  };
}
