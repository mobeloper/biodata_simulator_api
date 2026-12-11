import test from "node:test";
import assert from "node:assert/strict";
import { generateResp } from "../engine/signals/resp.js";
import { generateSpo2 } from "../engine/signals/spo2.js";

test("respiration rate matches requested rr; deterministic", () => {
  const r = generateResp({ seed: 1, rr: 12, durationSec: 120 });
  assert.deepEqual(r, generateResp({ seed: 1, rr: 12, durationSec: 120 }));
  assert.ok(Math.abs(r.labels.breathStarts.length / 2 - 12) < 2);
});

test("apnea: flat respiration and SpO2 desaturation after the same events", () => {
  const p = { seed: 3, apneaIndex: 40, durationSec: 900 };
  const resp = generateResp({ ...p, fs: 10 });
  const spo2 = generateSpo2({ ...p, fs: 1, baseline: 97 });
  assert.deepEqual(resp.labels.apneaEvents, spo2.labels.apneaEvents);
  assert.ok(resp.labels.apneaEvents.length >= 5);
  const a = resp.labels.apneaEvents[0];
  const mid = resp.samples.slice(Math.floor((a.start + 2) * 10), Math.floor((a.end - 2) * 10));
  assert.ok(Math.max(...mid) < 0.2);
  assert.ok(spo2.metrics.minPct <= 92);
  assert.ok(spo2.metrics.t90Pct > 0);
});

test("no apnea: SpO2 stays near baseline", () => {
  const s = generateSpo2({ seed: 1, baseline: 97, durationSec: 600 });
  assert.ok(s.metrics.minPct >= 93 && Math.abs(s.metrics.meanPct - 97) < 0.5);
});

test("validation", () => {
  assert.throws(() => generateResp({ rr: 1 }), RangeError);
  assert.throws(() => generateSpo2({ baseline: 10 }), RangeError);
});
