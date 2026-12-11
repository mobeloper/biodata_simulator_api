import { createRng } from "../rng.js";
import { stepTimes, ageFactor } from "./activity.js";

// Daily step counts at minute resolution (no raw waveform): sleep, sedentary time, walking bouts
// and occasional runs, scaled by age and activityLevel.
export const LEVELS = { sedentary: 0.5, moderate: 1, active: 1.8 };

export function generateSteps({ seed = 1, days = 1, age = 35, activityLevel = "moderate", startDate = "2026-01-01" } = {}) {
  if (!(days >= 1 && days <= 30)) throw new RangeError("days must be 1-30");
  if (!LEVELS[activityLevel]) throw new RangeError(`activityLevel must be one of ${Object.keys(LEVELS).join("|")}`);
  const rng = createRng(`${seed}:steps-day`);
  const perMinute = new Array(days * 1440).fill(0);
  const dailyTotals = [];
  for (let d = 0; d < days; d++) {
    const segs = [];
    const bouts = Math.max(1, Math.round(rng.normal(7, 2) * LEVELS[activityLevel] * ageFactor(age)));
    for (let b = 0; b < bouts; b++) {
      const startMin = rng.int(7 * 60, 21 * 60);
      const isRun = rng.next() < 0.05 * LEVELS[activityLevel] && age < 70;
      const lenMin = isRun ? rng.bounded(25, 8, 10, 60) : rng.bounded(9, 5, 2, 30);
      segs.push({ start: d * 86400 + startMin * 60, end: d * 86400 + (startMin + lenMin) * 60, activity: isRun ? "run" : "walk" });
    }
    segs.sort((a, b) => a.start - b.start);
    // drop overlaps so cadence/step spacing stays physical
    const clean = segs.filter((s, i) => i === 0 || s.start >= segs[i - 1].end);
    let total = 0;
    for (const s of stepTimes(clean, { seed: `${seed}:${d}`, age })) {
      const idx = Math.floor(s.t / 60);
      if (idx < perMinute.length) { perMinute[idx]++; total++; }
    }
    dailyTotals.push(total);
  }
  const mean = dailyTotals.reduce((a, b) => a + b, 0) / days;
  return { synthetic: true, seed, startDate, days, age, activityLevel, perMinute, dailyTotals, metrics: { meanDailySteps: Math.round(mean), maxMinuteCadence: Math.max(...perMinute) } };
}
