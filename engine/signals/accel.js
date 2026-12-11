import { createRng } from "../rng.js";
import { activitySegments, stepTimes } from "./activity.js";

// Waist/wrist-style tri-axial accelerometer in g. Gravity on z at rest; each step adds a heel-strike
// impulse (vertical), alternating lateral sway (x) and fore-aft braking/propulsion (y).
const PULSE = { walk: { az: 0.45, ay: 0.2, ax: 0.15, w: 0.06 }, run: { az: 1.9, ay: 0.7, ax: 0.35, w: 0.04 } };

export function generateAccel({ seed = 1, activity = "mixed", durationSec = 30, fs = 50, age = 35, noise = 0.01 } = {}) {
  if (!(fs >= 10 && fs <= 200)) throw new RangeError("fs must be 10-200");
  if (!(durationSec > 0 && durationSec <= 600)) throw new RangeError("durationSec must be >0 and <=600");
  const segments = activitySegments({ seed, durationSec, activity });
  const steps = stepTimes(segments, { seed, age });
  const rng = createRng(`${seed}:accel`);
  const n = Math.round(fs * durationSec);
  const x = new Float64Array(n), y = new Float64Array(n), z = new Float64Array(n).fill(1);
  const tilt = rng.normal(0, 0.05); // device orientation offset
  steps.forEach((s, i) => {
    const p = PULSE[s.activity];
    const side = i % 2 === 0 ? 1 : -1;
    const lo = Math.max(0, Math.floor((s.t - 4 * p.w) * fs));
    const hi = Math.min(n - 1, Math.ceil((s.t + 6 * p.w) * fs));
    for (let k = lo; k <= hi; k++) {
      const u = (k / fs - s.t) / p.w;
      const g = Math.exp(-0.5 * u * u);
      const rebound = Math.exp(-0.5 * ((u - 2) / 1.5) ** 2);
      z[k] += p.az * (g - 0.35 * rebound);
      y[k] += p.ay * (g - 0.5 * rebound);
      x[k] += side * p.ax * g;
    }
  });
  const phase = rng.next() * 6.28;
  for (let k = 0; k < n; k++) {
    const breath = 0.004 * Math.sin(2 * Math.PI * 0.25 * (k / fs) + phase);
    x[k] = Math.round((x[k] + tilt + rng.normal(0, noise)) * 1e4) / 1e4;
    y[k] = Math.round((y[k] + breath + rng.normal(0, noise)) * 1e4) / 1e4;
    z[k] = Math.round((z[k] - tilt * tilt / 2 + breath + rng.normal(0, noise)) * 1e4) / 1e4;
  }
  const counted = steps.filter((s) => s.t < durationSec);
  const active = segments.filter((s) => s.activity !== "rest").reduce((a, s) => a + s.end - s.start, 0);
  return {
    synthetic: true, seed, unit: "g", fs, durationSec,
    labels: { stepTimes: counted.map((s) => Math.round(s.t * 1000) / 1000), segments },
    metrics: { steps: counted.length, activeSeconds: Math.round(active), meanCadenceSpm: active ? Math.round((counted.length * 60) / active) : 0 },
    axes: { x: Array.from(x), y: Array.from(y), z: Array.from(z) },
  };
}
