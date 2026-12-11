import { createRng } from "../rng.js";

// Shared breathing model: breath times plus apnea events. Respiration and SpO2 are both
// derived from it, so a desaturation always follows its apnea event.
export function generateBreathing({ seed = 1, rr = 15, durationSec = 60, apneaIndex = 0 } = {}) {
  if (!(rr >= 4 && rr <= 60)) throw new RangeError("rr must be 4-60 breaths/min");
  if (!(durationSec > 0 && durationSec <= 3600)) throw new RangeError("durationSec must be >0 and <=3600");
  if (!(apneaIndex >= 0 && apneaIndex <= 120)) throw new RangeError("apneaIndex must be 0-120 events/hour");
  const rng = createRng(`${seed}:breathing`);

  // Apnea events: Poisson-like arrivals, 10-40 s each
  const apneas = [];
  if (apneaIndex > 0) {
    let t = rng.next() * 60;
    while (t < durationSec) {
      const len = rng.bounded(20, 7, 10, 40);
      apneas.push({ start: Math.round(t * 10) / 10, end: Math.round((t + len) * 10) / 10 });
      t += len + (-Math.log(1 - rng.next()) * 3600) / apneaIndex;
    }
  }
  const inApnea = (t) => apneas.some((a) => t >= a.start && t < a.end);

  const breaths = [];
  let t = rng.next() * (60 / rr);
  while (t < durationSec + 5) {
    if (inApnea(t)) { t = apneas.find((a) => t >= a.start && t < a.end).end; continue; }
    const period = (60 / rr) * (1 + rng.normal(0, 0.06));
    breaths.push({ t, period: Math.max(0.5, period), depth: Math.max(0.4, 1 + rng.normal(0, 0.1)) });
    t += Math.max(0.5, period);
  }
  return { rr, breaths, apneas };
}
