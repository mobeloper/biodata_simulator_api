import test from "node:test";
import assert from "node:assert/strict";
import { generateEeg } from "../engine/signals/eeg.js";

const rel = (state, extra = {}) => generateEeg({ seed: 4, state, durationSec: 20, ...extra }).metrics;

test("deterministic, correct length, µV range plausible", () => {
  const a = generateEeg({ seed: 1, fs: 128, durationSec: 5 });
  assert.deepEqual(a, generateEeg({ seed: 1, fs: 128, durationSec: 5 }));
  assert.equal(a.samples.length, 640);
  assert.ok(Math.max(...a.samples.map(Math.abs)) < 150);
});

test("eyes closed: alpha dominant at ~10 Hz and stronger than eyes open", () => {
  const c = rel("awake_eyes_closed"), o = rel("awake_eyes_open");
  assert.ok(c.relativePct.alpha > 40, JSON.stringify(c));
  assert.ok(c.dominantHz >= 8 && c.dominantHz < 13);
  assert.ok(c.relativePct.alpha > o.relativePct.alpha + 15, JSON.stringify(o));
});

test("N3 is delta-dominant; REM has more theta/beta than N3; N2 has spindles", () => {
  const n3 = rel("n3"), rem = rel("rem");
  assert.ok(n3.relativePct.delta > 60, JSON.stringify(n3));
  assert.ok(rem.relativePct.delta < n3.relativePct.delta - 20);
  assert.ok(generateEeg({ seed: 4, state: "n2", durationSec: 30 }).labels.events.some((e) => e.type === "spindle"));
});

test("3 Hz spike-wave seizure is labelled, large and dominated by ~3 Hz", () => {
  const s = generateEeg({ seed: 1, state: "seizure_3hz", durationSec: 10 });
  assert.ok(Math.max(...s.samples) > 100);
  assert.ok(s.metrics.dominantHz >= 2.5 && s.metrics.dominantHz <= 3.5, String(s.metrics.dominantHz));
  assert.equal(s.labels.events[0].type, "spike_wave_discharge");
});

test("alpha peak slows in children and elderly; validation", () => {
  assert.ok(generateEeg({ seed: 1, age: 3, durationSec: 1 }).alphaPeakHz < 8);
  assert.ok(generateEeg({ seed: 1, age: 90, durationSec: 1 }).alphaPeakHz < 9.2);
  assert.throws(() => generateEeg({ state: "x" }), RangeError);
});
