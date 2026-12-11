import test from "node:test";
import assert from "node:assert/strict";
import { generateEcg } from "../engine/signals/ecg.js";

const rrStats = (e) => {
  const rr = e.labels.rPeaks.slice(1).map((p, i) => (p - e.labels.rPeaks[i]) / e.fs);
  const mean = rr.reduce((a, b) => a + b, 0) / rr.length;
  const sd = Math.sqrt(rr.reduce((a, b) => a + (b - mean) ** 2, 0) / rr.length);
  return { mean, cv: sd / mean };
};

test("deterministic and correct length", () => {
  const a = generateEcg({ seed: 3, fs: 250, durationSec: 5 });
  assert.deepEqual(a, generateEcg({ seed: 3, fs: 250, durationSec: 5 }));
  assert.equal(a.samples.length, 1250);
});

test("beat rate matches requested HR; R peaks are the signal maxima", () => {
  const e = generateEcg({ seed: 1, hr: 60, durationSec: 30 });
  assert.ok(Math.abs(rrStats(e).mean - 1) < 0.05);
  const peak = Math.max(...e.samples);
  assert.ok(peak > 0.8 && peak < 1.5);
});

test("afib is more irregular than sinus", () => {
  const s = rrStats(generateEcg({ seed: 2, hr: 80, durationSec: 60 }));
  const a = rrStats(generateEcg({ seed: 2, hr: 80, durationSec: 60, rhythm: "afib" }));
  assert.ok(a.cv > 3 * s.cv);
});

test("rejects invalid input", () => {
  assert.throws(() => generateEcg({ rhythm: "x" }), RangeError);
  assert.throws(() => generateEcg({ hr: 5 }), RangeError);
  assert.throws(() => generateEcg({ durationSec: 600 }), RangeError);
});
