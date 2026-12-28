import { SEVERITY } from "../conditions.js";
import { createRng } from "../rng.js";

// Bouti et al. (2024), table 2, https://doi.org/10.7759/cureus.61095 (CC BY 4.0).
// Adult Moroccan reference means: intercept + age (years) + standing height (cm).
// Restrict inputs to a shared adult range. No paediatric extrapolation or clinical interpretation.
function reference(age, sex, h) {
  if (sex === "female") return {
    fvc: -3.913 - 0.014 * age + 0.047 * h,
    fev1: -2.200 - 0.018 * age + 0.035 * h,
    pef: -3.188 - 0.006 * age + 0.058 * h,
  };
  return {
    fvc: -7.639 - 0.022 * age + 0.075 * h,
    fev1: -4.403 - 0.029 * age + 0.054 * h,
    pef: -6.859 - 0.025 * age + 0.095 * h,
  };
}

const fs = 100, durationSec = 8, peakTime = 0.1;
const round = (v) => Math.round(v * 1e6) / 1e6;
const clamp = (x, lo, hi) => Math.min(hi, Math.max(lo, x));

// One volume curve and its derivative. After a linear rise to PEF, the remaining
// volume falls as a mix of fast and slow powers of the fraction of time left.
// The weight fixes the slope at the peak. Fit the fast exponent to the 1 s volume.
function expiration(fvc, pef, ratio) {
  const left = fvc - pef * peakTime / 2;
  const span = durationSec - peakTime;
  const mean = pef * span / left;
  const slow = 2;
  const weight = (fast) => (mean - slow) / (fast - slow);
  const u1 = (durationSec - 1) / span;
  const target = fvc * (1 - ratio);
  let lo = mean, hi = 128;
  for (let i = 0; i < 36; i++) {
    const fast = (lo + hi) / 2, w = weight(fast);
    const remaining = left * (w * u1 ** fast + (1 - w) * u1 ** slow);
    if (remaining < target) lo = fast;
    else hi = fast;
  }
  const fast = (lo + hi) / 2, w = weight(fast);
  const volumeL = [], flowLps = [];
  for (let i = 0; i <= durationSec * fs; i++) {
    const t = i / fs;
    if (t <= peakTime) {
      const flow = pef * t / peakTime;
      volumeL.push(round(flow * t / 2));
      flowLps.push(round(flow));
    } else {
      const u = (durationSec - t) / span;
      volumeL.push(round(fvc - left * (w * u ** fast + (1 - w) * u ** slow)));
      flowLps.push(round(left / span * (w * fast * u ** (fast - 1) + (1 - w) * slow * u ** (slow - 1))));
    }
  }
  return { volumeL, flowLps };
}

export function generateSpirometry({ seed = 1, age = 40, sex = "female", heightCm, condition = "healthy", severity = "moderate", bronchodilator = "pre" } = {}) {
  if (!Number.isFinite(age) || age < 18 || age > 85) throw new RangeError("spirometry requires age 18-85");
  if (!["female", "male"].includes(sex)) throw new RangeError("sex must be female|male");
  if (!Object.hasOwn(SEVERITY, severity)) throw new RangeError("unknown severity");
  if (!["pre", "post"].includes(bronchodilator)) throw new RangeError("bronchodilator must be pre|post");
  const rng = createRng(`${seed}:spirometry`);
  const height = rng.bounded(sex === "female" ? 160.5 : 173.8, 7, 149, 182);
  heightCm ??= Math.round(height * 10) / 10;
  if (!Number.isFinite(heightCm) || heightCm < 149 || heightCm > 182) throw new RangeError("heightCm must be 149-182");
  const ref = reference(age, sex, heightCm);

  // Synthetic obstruction and response settings, not treatment predictions.
  // Scooped expiratory limb: https://pmc.ncbi.nlm.nih.gov/articles/PMC5732561/
  const copd = condition === "copd", asthma = condition === "asthma";
  const normal = clamp(ref.fev1 / ref.fvc + rng.normal(0, 0.012), 0.75, 0.89);
  const drop = (copd ? 0.22 : asthma ? 0.12 : 0) * (0.8 + 0.2 * SEVERITY[severity]);
  const pre = copd ? Math.min(normal - drop, 0.64) : normal - drop;
  const recovery = bronchodilator === "post" ? (asthma ? 0.5 : 0.2) : 0;
  const ratio = pre + (normal - pre) * recovery;
  const scale = rng.bounded(1, 0.04, 0.9, 1.1);
  const fvc = ref.fvc * scale;
  const pef = clamp(ref.pef * scale * (1 - 0.7 * (normal - ratio)), 1.1 * fvc, 3.2 * fvc);
  const { volumeL, flowLps } = expiration(fvc, pef, ratio);
  const peakFlowIndex = peakTime * fs;
  return {
    synthetic: true, seed, age, sex, heightCm, fs, durationSec, volumeL, flowLps,
    labels: { pattern: copd || asthma ? condition : "unobstructed", bronchodilator, peakFlowIndex, oneSecondIndex: fs },
    metrics: { fev1L: volumeL[fs], fvcL: volumeL.at(-1), fev1Fvc: round(volumeL[fs] / volumeL.at(-1)), pefLps: flowLps[peakFlowIndex] },
  };
}
