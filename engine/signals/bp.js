import { createRng } from "../rng.js";
import { generateBeats, validateBeatParams } from "./beats.js";

// Arterial blood-pressure waveform (mmHg, like an arterial line) from the same beats as ECG/PPG/HRV.
// Each beat adds a pressure pulse (fast upstroke, Windkessel decay, dicrotic notch) that arrives after the
// pulse transit time. Pulse strength follows stroke volume: weak for PVC/PAC/VT, interval-dependent in AFib.
// The summed signal is rescaled so mean systolic/diastolic equal the requested sbp/dbp.
const RISE = 0.12, DECAY = 0.35;
const pulse = (tau) => (tau < 0 ? 0 : tau < RISE ? 0.5 * (1 - Math.cos((Math.PI * tau) / RISE))
  : Math.exp(-(tau - RISE) / DECAY) + 0.07 * Math.exp(-0.5 * ((tau - 0.3) / 0.04) ** 2));

export function generateBp({
  seed = 1, hr, fs = 125, durationSec = 10, rhythm = "sinus", sbp = 120, dbp = 80,
  noise = 0.5, ectopicRate, ptt = 0.15,
} = {}) {
  if (!(fs >= 25 && fs <= 500)) throw new RangeError("fs must be 25-500");
  if (!(durationSec > 0 && durationSec <= 60)) throw new RangeError("durationSec must be >0 and <=60");
  if (!(sbp > dbp && dbp >= 30 && sbp <= 280)) throw new RangeError("need 30 <= dbp < sbp <= 280");
  const { hr: nominalHr, beats } = generateBeats({ seed, hr, durationSec, rhythm, ectopicRate });
  validateBeatParams({ hr: nominalHr, durationSec, rhythm });

  const rng = createRng(`${seed}:bp`);
  const n = Math.round(fs * durationSec);
  const p = new Float64Array(n);
  const meanRR = 60 / nominalHr;
  const onsets = [];
  for (const b of beats) {
    const strength = b.type === "pvc" ? 0.25 : b.type === "pac" ? 0.75 : b.type === "vt" ? 0.5
      : rhythm === "afib" ? Math.min(1.2, Math.max(0.5, b.rr / meanRR)) : 1;
    const resp = 1 + 0.04 * Math.sin(2 * Math.PI * 0.25 * b.t);
    const m = strength * resp * (1 + rng.normal(0, 0.02));
    const onset = b.t + ptt;
    onsets.push(onset);
    const lo = Math.max(0, Math.floor(onset * fs)), hi = Math.min(n - 1, Math.ceil((onset + 2.5) * fs));
    for (let k = lo; k <= hi; k++) p[k] += m * pulse(k / fs - onset);
  }

  // Per-beat raw min/max inside the window, then affine-map means to the target sbp/dbp.
  const win = [];
  for (let i = 0; i < onsets.length - 1; i++) {
    const a = Math.floor(onsets[i] * fs), z = Math.floor(onsets[i + 1] * fs);
    if (a < 0 || z >= n || z <= a) continue;
    let mx = -Infinity, mn = Infinity;
    for (let k = a; k < z; k++) { if (p[k] > mx) mx = p[k]; if (p[k] < mn) mn = p[k]; }
    win.push({ a, z, mx, mn });
  }
  if (!win.length) throw new RangeError("durationSec too short for a pressure waveform");
  const mean = (arr) => arr.reduce((s, v) => s + v, 0) / arr.length;
  const rawMax = mean(win.map((w) => w.mx)), rawMin = mean(win.map((w) => w.mn));
  const scale = (sbp - dbp) / (rawMax - rawMin);
  const toMm = (v) => dbp + (v - rawMin) * scale;

  const beatSbp = win.map((w) => Math.round(toMm(w.mx) * 10) / 10);
  const beatDbp = win.map((w) => Math.round(toMm(w.mn) * 10) / 10);
  const systolicPeaks = [];
  for (const w of win) { let best = w.a; for (let k = w.a; k < w.z; k++) if (p[k] > p[best]) best = k; systolicPeaks.push(best); }

  const samples = Array.from(p, (v) => Math.round((toMm(v) + rng.normal(0, noise)) * 100) / 100);
  const ms = mean(beatSbp), md = mean(beatDbp);
  return {
    synthetic: true, seed, rhythm, unit: "mmHg", fs, durationSec, nominalHr,
    labels: { systolicPeaks, beatSbp, beatDbp },
    metrics: {
      meanSbp: Math.round(ms), meanDbp: Math.round(md), meanArterialPressure: Math.round(md + (ms - md) / 3), pulsePressure: Math.round(ms - md),
    },
    samples,
  };
}
