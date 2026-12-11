import test from "node:test";
import assert from "node:assert/strict";
import { generateBp } from "../engine/signals/bp.js";
import { generatePpg } from "../engine/signals/ppg.js";

test("deterministic; means hit requested sbp/dbp; MAP and pulse pressure consistent", () => {
  const a = generateBp({ seed: 1, durationSec: 20, sbp: 135, dbp: 85 });
  assert.deepEqual(a, generateBp({ seed: 1, durationSec: 20, sbp: 135, dbp: 85 }));
  assert.ok(Math.abs(a.metrics.meanSbp - 135) <= 1 && Math.abs(a.metrics.meanDbp - 85) <= 1, JSON.stringify(a.metrics));
  assert.equal(a.metrics.pulsePressure, a.metrics.meanSbp - a.metrics.meanDbp);
  assert.ok(a.metrics.meanArterialPressure > 85 && a.metrics.meanArterialPressure < 135);
});

test("PVC beats produce weaker pulses; beat times are shared with the PPG", () => {
  const p = { seed: 9, rhythm: "pvc", hr: 70, durationSec: 30, ectopicRate: 0.2 };
  const bp = generateBp(p);
  const ppg = generatePpg({ ...p, fs: 125 });
  assert.ok(Math.min(...bp.labels.beatSbp) < bp.metrics.meanSbp - 15);
  // BP pulse arrives ~0.15 s after R; PPG ~0.2 s after R: systolic peaks of the same beat are close in time
  const d = bp.labels.systolicPeaks.slice(1, 6).map((s, i) => Math.abs(s / 125 - ppg.labels.systolicPeaks[i + 1] / 125));
  assert.ok(d.every((x) => x < 0.4), JSON.stringify(d));
});

test("AFib pressure is more variable beat-to-beat than sinus", () => {
  const sd = (a) => { const m = a.reduce((s, v) => s + v, 0) / a.length; return Math.sqrt(a.reduce((s, v) => s + (v - m) ** 2, 0) / a.length); };
  const s = sd(generateBp({ seed: 2, durationSec: 60 }).labels.beatSbp);
  const f = sd(generateBp({ seed: 2, durationSec: 60, rhythm: "afib" }).labels.beatSbp);
  assert.ok(f > 2 * s, `${f} vs ${s}`);
});

test("validation", () => {
  assert.throws(() => generateBp({ sbp: 70, dbp: 90 }), RangeError);
  assert.throws(() => generateBp({ rhythm: "x" }), RangeError);
});
