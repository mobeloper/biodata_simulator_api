import { createRng } from "../rng.js";

// Single-channel scalp EEG (µV) built from band oscillators (delta/theta/alpha/beta/gamma),
// 1/f background, and state-specific events (N2 sleep spindles, 3 Hz spike-wave seizure).
export const BANDS = { delta: [0.5, 4], theta: [4, 8], alpha: [8, 13], beta: [13, 30], gamma: [30, 45] };
export const STATES = ["awake_eyes_open", "awake_eyes_closed", "drowsy", "n1", "n2", "n3", "rem", "seizure_3hz"];

// amplitude (µV) of each band oscillator per state
const AMP = {
  awake_eyes_open:   { delta: 4,  theta: 3,  alpha: 5,  beta: 6,  gamma: 1.5 },
  awake_eyes_closed: { delta: 3,  theta: 3,  alpha: 18, beta: 4,  gamma: 1 },
  drowsy:            { delta: 6,  theta: 9,  alpha: 10, beta: 3,  gamma: 1 },
  n1:                { delta: 6,  theta: 9,  alpha: 5,  beta: 3,  gamma: 1 },
  n2:                { delta: 12, theta: 8,  alpha: 3,  beta: 2.5, gamma: 0.8 },
  n3:                { delta: 80, theta: 5,  alpha: 2,  beta: 1.5, gamma: 0.5 },
  rem:               { delta: 5,  theta: 7,  alpha: 5,  beta: 6,  gamma: 2.5 },
  seizure_3hz:       { delta: 5,  theta: 5,  alpha: 4,  beta: 3,  gamma: 1 },
};

function pink(rng) { // Paul Kellet's economy pink-noise filter
  let b0 = 0, b1 = 0, b2 = 0;
  return () => {
    const w = rng.normal(0, 1);
    b0 = 0.99765 * b0 + w * 0.099046; b1 = 0.963 * b1 + w * 0.2965164; b2 = 0.57 * b2 + w * 1.0526913;
    return (b0 + b1 + b2 + w * 0.1848) / 3;
  };
}

export function bandPowers(samples, fs) {
  const n = samples.length, mean = samples.reduce((a, b) => a + b, 0) / n;
  const power = {}; let total = 0, best = { f: 0, p: 0 };
  for (const [name, [lo, hi]] of Object.entries(BANDS)) {
    let p = 0;
    for (let f = lo; f < hi; f += 0.5) {
      let re = 0, im = 0;
      for (let k = 0; k < n; k++) { const a = (2 * Math.PI * f * k) / fs; const v = (samples[k] - mean) * (0.5 - 0.5 * Math.cos((2 * Math.PI * k) / (n - 1))); re += v * Math.cos(a); im -= v * Math.sin(a); }
      const pw = (re * re + im * im) / n; p += pw; if (pw > best.p) best = { f, p: pw };
    }
    power[name] = p; total += p;
  }
  const rel = Object.fromEntries(Object.entries(power).map(([k, v]) => [k, Math.round((1000 * v) / total) / 10]));
  return { relativePct: rel, dominantHz: best.f };
}

export function generateEeg({ seed = 1, state = "awake_eyes_closed", fs = 128, durationSec = 10, age = 30, noise = 1 } = {}) {
  if (!STATES.includes(state)) throw new RangeError(`state must be one of ${STATES.join("|")}`);
  if (!(fs >= 64 && fs <= 512)) throw new RangeError("fs must be 64-512");
  if (!(durationSec > 0 && durationSec <= 30)) throw new RangeError("durationSec must be >0 and <=30");
  if (!(age >= 0 && age <= 120)) throw new RangeError("age must be 0-120");
  const rng = createRng(`${seed}:eeg`);
  const n = Math.round(fs * durationSec);
  const out = new Float64Array(n);
  const alphaHz = Math.min(10, 6 + 0.4 * age) - (age > 60 ? 0.03 * (age - 60) : 0); // alpha peak slows in infancy and old age
  const centre = { delta: 2, theta: 6, alpha: alphaHz, beta: 20, gamma: 38 };
  const amp = AMP[state];

  for (const [band, [lo, hi]] of Object.entries(BANDS)) {
    // 4 sinusoids spread across the band with slowly varying amplitude envelopes
    for (let i = 0; i < 4; i++) {
      const f = band === "alpha" ? centre.alpha + rng.normal(0, 0.4) : lo + (hi - lo) * rng.next();
      const share = band === "alpha" ? 1 / 4 : 1 / 4;
      const ph = rng.next() * 6.283, envPh = rng.next() * 6.283, envF = 0.1 + 0.3 * rng.next();
      for (let k = 0; k < n; k++) {
        const t = k / fs;
        out[k] += amp[band] * Math.sqrt(2) * Math.sqrt(share) * (0.75 + 0.25 * Math.sin(2 * Math.PI * envF * t + envPh)) * Math.sin(2 * Math.PI * f * t + ph);
      }
    }
  }
  const pk = pink(rng);
  for (let k = 0; k < n; k++) out[k] += 7 * noise * pk();

  const events = [];
  if (state === "n2") { // sleep spindles: ~13 Hz Gaussian-windowed bursts every 4-9 s
    for (let t = rng.bounded(3, 1, 0.5, 6); t < durationSec - 1; t += rng.bounded(6, 2, 3.5, 10)) {
      const len = rng.bounded(1, 0.3, 0.5, 1.6);
      events.push({ type: "spindle", start: Math.round(t * 100) / 100, end: Math.round((t + len) * 100) / 100 });
      for (let k = Math.floor(t * fs); k < Math.min(n, Math.floor((t + len) * fs)); k++) {
        const u = (k / fs - t - len / 2) / (len / 4);
        out[k] += 18 * Math.exp(-0.5 * u * u) * Math.sin(2 * Math.PI * 13 * (k / fs));
      }
    }
  }
  if (state === "seizure_3hz") { // spike-and-wave complexes at 3 Hz
    events.push({ type: "spike_wave_discharge", start: 0, end: durationSec });
    for (let t = 0.1; t < durationSec; t += 1 / 3) {
      for (let k = Math.floor(t * fs); k < Math.min(n, Math.floor((t + 0.33) * fs)); k++) {
        const u = k / fs - t;
        out[k] += 140 * Math.exp(-0.5 * ((u - 0.03) / 0.012) ** 2) - 70 * Math.exp(-0.5 * ((u - 0.17) / 0.07) ** 2);
      }
    }
  }
  const samples = Array.from(out, (v) => Math.round(v * 100) / 100);
  return { synthetic: true, seed, state, unit: "uV", fs, durationSec, alphaPeakHz: Math.round(alphaHz * 10) / 10, labels: { events }, metrics: bandPowers(samples, fs), samples };
}
