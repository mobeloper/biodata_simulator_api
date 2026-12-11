import { createRng } from "../rng.js";

// Continuous glucose monitor (CGM) simulator. Plasma glucose = basal + circadian/dawn effect
// + sum of meal responses (gamma-shaped kernels) - insulin action (type 1 only), then passed
// through an interstitial-lag filter and sensor noise (AR(1)), clipped to the sensor range.
export const CGM_PROFILES = {
  healthy:        { fasting: 90,  gain: 0.7, tauMeal: 40, noise: 2.5, insulin: false },
  prediabetes:    { fasting: 108, gain: 1.1, tauMeal: 55, noise: 3,   insulin: false },
  type2_diabetes: { fasting: 135, gain: 1.4, tauMeal: 70, noise: 4,   insulin: false },
  type1_diabetes: { fasting: 140, gain: 2.0, tauMeal: 45, noise: 4,   insulin: true  },
};

const kernel = (t, tau) => (t <= 0 ? 0 : (t / tau) * Math.exp(1 - t / tau)); // peak = 1 at t = tau

export function generateCgm({
  seed = 1, condition = "healthy", days = 1, intervalMin = 5, fastingMgdl, meals,
  noise, lagMin = 8, dropoutRate = 0, startTime = "2026-01-01T00:00:00Z",
} = {}) {
  const p = CGM_PROFILES[condition];
  if (!p) throw new RangeError(`condition must be one of ${Object.keys(CGM_PROFILES).join("|")}`);
  if (!(days >= 0.04 && days <= 14)) throw new RangeError("days must be 0.04-14");
  if (!(intervalMin >= 1 && intervalMin <= 15)) throw new RangeError("intervalMin must be 1-15");
  if (!(dropoutRate >= 0 && dropoutRate < 1)) throw new RangeError("dropoutRate must be 0-<1");

  const rng = createRng(`${seed}:cgm`);
  const totalMin = days * 1440;
  const base = fastingMgdl ?? p.fasting;
  const sd = noise ?? p.noise;

  // Meals: given as [{tMin, carbsG}] or auto-generated (breakfast/lunch/dinner + occasional snack)
  let mealList = meals;
  if (!mealList) {
    mealList = [];
    for (let d = 0; d < Math.ceil(days); d++) {
      for (const [hour, carbs] of [[7.5, 45], [12.5, 65], [18.5, 75]]) {
        mealList.push({ tMin: Math.round(d * 1440 + hour * 60 + rng.normal(0, 25)), carbsG: Math.round(Math.max(15, rng.normal(carbs, 15))) });
      }
      if (rng.next() < 0.4) mealList.push({ tMin: Math.round(d * 1440 + (15.5 + rng.normal(0, 1)) * 60), carbsG: Math.round(rng.bounded(25, 8, 10, 45)) });
    }
    mealList = mealList.filter((m) => m.tMin >= 0 && m.tMin < totalMin).sort((a, b) => a.tMin - b.tMin);
  }
  // Type 1: insulin bolus per meal, imperfectly matched to carbs (can cause post-meal lows)
  const bolus = mealList.map((m) => (p.insulin ? m.carbsG * p.gain * rng.bounded(0.85, 0.35, 0.3, 1.7) : 0));
  const dawn = rng.bounded(8, 3, 0, 15);

  const n = Math.floor(totalMin / intervalMin);
  const out = new Array(n);
  const plasma = new Float64Array(n);
  let sensor = base, ar = 0;
  const alpha = intervalMin / (intervalMin + lagMin);

  for (let i = 0; i < n; i++) {
    const t = i * intervalMin;
    const hourOfDay = (t / 60) % 24;
    let g = base + dawn * Math.exp(-0.5 * ((hourOfDay - 6) / 1.5) ** 2); // dawn phenomenon
    mealList.forEach((m, j) => {
      g += m.carbsG * p.gain * kernel(t - m.tMin, p.tauMeal);
      if (p.insulin) g -= bolus[j] * (p.tauMeal / 110) * kernel(t - m.tMin - 20, 110);
    });
    plasma[i] = g;
    sensor += (g - sensor) * alpha; // interstitial lag
    ar = 0.7 * ar + rng.normal(0, sd);
    const v = Math.min(400, Math.max(40, sensor + ar));
    out[i] = rng.next() < dropoutRate ? null : Math.round(v);
  }

  const vals = out.filter((v) => v !== null);
  const mean = vals.reduce((s, v) => s + v, 0) / (vals.length || 1);
  const sdev = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / (vals.length || 1));
  const pct = (f) => Math.round((1000 * vals.filter(f).length) / (vals.length || 1)) / 10;
  const t0 = Date.parse(startTime);

  return {
    synthetic: true, seed, condition, unit: "mg/dL", intervalMin, startTime,
    labels: { meals: mealList, bolusUnitsMgdl: p.insulin ? bolus.map((b) => Math.round(b)) : undefined },
    metrics: {
      meanMgdl: Math.round(mean), sdMgdl: Math.round(sdev), cvPct: Math.round((1000 * sdev) / mean) / 10,
      gmiPct: Math.round((3.31 + 0.02392 * mean) * 10) / 10,
      timeInRangePct: pct((v) => v >= 70 && v <= 180), timeBelow70Pct: pct((v) => v < 70), timeAbove180Pct: pct((v) => v > 180),
    },
    timestamps: Array.from({ length: n }, (_, i) => new Date(t0 + i * intervalMin * 60000).toISOString()),
    values: out,
  };
}
