import { createRng } from "../rng.js";

// Shared activity timeline: accelerometer waveform and step counts are both derived from these
// segments + step times, so steps always match the raw signal for the same seed.
export const ACTIVITIES = ["rest", "walk", "run", "mixed"];
const CADENCE = { walk: [105, 8], run: [165, 10] }; // steps/min [mean, sd]

const ageFactor = (age) => (age > 60 ? Math.max(0.6, 1 - 0.008 * (age - 60)) : 1);

export function activitySegments({ seed = 1, durationSec = 60, activity = "mixed", startSec = 0 } = {}) {
  if (!ACTIVITIES.includes(activity)) throw new RangeError(`activity must be one of ${ACTIVITIES.join("|")}`);
  const rng = createRng(`${seed}:activity`);
  const segs = [];
  if (activity !== "mixed") return [{ start: startSec, end: startSec + durationSec, activity }];
  let t = startSec;
  const end = startSec + durationSec;
  while (t < end) {
    const r = rng.next();
    const kind = r < 0.35 ? "rest" : r < 0.85 ? "walk" : "run";
    const len = Math.min(end - t, rng.bounded(40, 20, 10, 120));
    segs.push({ start: t, end: t + len, activity: kind });
    t += len;
  }
  return segs;
}

/** Step times (s) within segments; cadence depends on activity and age. */
export function stepTimes(segments, { seed = 1, age = 35 } = {}) {
  const rng = createRng(`${seed}:steps`);
  const steps = [];
  for (const s of segments) {
    if (s.activity === "rest") continue;
    const [m, sd] = CADENCE[s.activity];
    const cadence = rng.bounded(m * ageFactor(age), sd, 60, 200);
    let t = s.start + rng.next() * 0.5;
    while (t < s.end) {
      steps.push({ t, cadence, activity: s.activity });
      t += (60 / cadence) * (1 + rng.normal(0, 0.03));
    }
  }
  return steps;
}

export { ageFactor, CADENCE };
