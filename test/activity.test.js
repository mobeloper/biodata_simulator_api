import test from "node:test";
import assert from "node:assert/strict";
import { generateAccel } from "../engine/signals/accel.js";
import { generateSteps } from "../engine/signals/steps.js";

test("accelerometer: deterministic; rest ~1 g on z with no steps", () => {
  const a = generateAccel({ seed: 1, activity: "rest", durationSec: 20 });
  assert.deepEqual(a, generateAccel({ seed: 1, activity: "rest", durationSec: 20 }));
  assert.equal(a.metrics.steps, 0);
  const mean = a.axes.z.reduce((s, v) => s + v, 0) / a.axes.z.length;
  assert.ok(Math.abs(mean - 1) < 0.02);
});

test("walk vs run: cadence, step counts and impact amplitude", () => {
  const w = generateAccel({ seed: 2, activity: "walk", durationSec: 60 });
  const r = generateAccel({ seed: 2, activity: "run", durationSec: 60 });
  assert.ok(w.metrics.steps > 80 && w.metrics.steps < 140, String(w.metrics.steps));
  assert.ok(r.metrics.steps > 140 && r.metrics.steps < 200, String(r.metrics.steps));
  assert.ok(Math.max(...r.axes.z) > Math.max(...w.axes.z) + 0.8);
  assert.equal(w.metrics.steps, w.labels.stepTimes.length);
});

test("daily steps: plausible, age and activity level matter", () => {
  const mod = generateSteps({ seed: 1, days: 14, age: 35 }).metrics.meanDailySteps;
  const old = generateSteps({ seed: 1, days: 14, age: 85 }).metrics.meanDailySteps;
  const sed = generateSteps({ seed: 1, days: 14, age: 35, activityLevel: "sedentary" }).metrics.meanDailySteps;
  assert.ok(mod > 3000 && mod < 14000, String(mod));
  assert.ok(old < mod && sed < mod);
  assert.equal(generateSteps({ seed: 1, days: 2 }).perMinute.length, 2880);
});

test("validation", () => {
  assert.throws(() => generateAccel({ activity: "fly" }), RangeError);
  assert.throws(() => generateSteps({ days: 100 }), RangeError);
});
