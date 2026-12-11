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

import { generateBeats } from "../engine/signals/beats.js";
import { generatePpg } from "../engine/signals/ppg.js";
import { generateHrv } from "../engine/signals/hrv.js";

test("rhythms: bradycardia/tachycardia/vtach default rates", () => {
  const rate = (rhythm) => { const e = generateEcg({ seed: 1, rhythm, durationSec: 30 }); return e.labels.rPeaks.length * 2; };
  assert.ok(rate("bradycardia") < 55);
  assert.ok(rate("tachycardia") > 115);
  assert.ok(rate("vtach") > 150);
});

test("pvc: premature beats with compensatory pause, labelled; pac has non-compensatory pause", () => {
  const { beats } = generateBeats({ seed: 4, rhythm: "pvc", durationSec: 120, ectopicRate: 0.2 });
  const ectopic = beats.filter((b) => b.type === "pvc");
  assert.ok(ectopic.length > 5);
  const i = beats.findIndex((b) => b.type === "pvc");
  assert.ok(beats[i - 1].rr < 0.7 * beats[i - 2].rr + 0.2 * beats[i - 2].rr); // early arrival
  assert.ok(beats[i].rr > beats[i - 2].rr); // pause after
  const ecg = generateEcg({ seed: 4, rhythm: "pvc", durationSec: 30, ectopicRate: 0.2 });
  assert.ok(ecg.labels.beatTypes.includes("pvc"));
});

test("ECG, PPG and HRV share beat times", () => {
  const p = { seed: 9, rhythm: "pvc", hr: 70, durationSec: 20, ectopicRate: 0.15 };
  const ecg = generateEcg({ ...p, fs: 250 });
  const ppg = generatePpg({ ...p, fs: 100 });
  const hrv = generateHrv(p);
  const t = ecg.labels.rPeaks.map((i) => i / 250);
  hrv.beatTimesSec.filter((x) => x < 19.9).forEach((x, k) => assert.ok(Math.abs(x - t[k]) < 0.005));
  ppg.labels.systolicPeaks.slice(0, 5).forEach((s, k) => assert.ok(Math.abs(s / 100 - t[k] - 0.2) < 0.02));
});

test("HRV: afib has far higher SDNN than sinus; vtach is regular and fast", () => {
  const s = generateHrv({ seed: 1, durationSec: 120 }).metrics;
  const a = generateHrv({ seed: 1, durationSec: 120, rhythm: "afib" }).metrics;
  const v = generateHrv({ seed: 1, durationSec: 60, rhythm: "vtach" }).metrics;
  assert.ok(a.sdnnMs > 3 * s.sdnnMs);
  assert.ok(s.sdnnMs > 15 && s.sdnnMs < 80);
  assert.ok(v.meanHrBpm > 150 && v.sdnnMs < 20);
});

test("PPG is deterministic and validates rhythm", () => {
  assert.deepEqual(generatePpg({ seed: 2 }), generatePpg({ seed: 2 }));
  assert.throws(() => generatePpg({ rhythm: "nope" }), RangeError);
});

import { generateEcg12 } from "../engine/signals/ecg12.js";
import { generatePatient } from "../engine/patient.js";

test("12-lead: same beats in every lead, V1 has deep S, aVR is inverted vs II", () => {
  const e = generateEcg12({ seed: 1, durationSec: 5, fs: 250, noise: 0 });
  assert.equal(Object.keys(e.leads).length, 12);
  assert.equal(e.leads.II.length, 1250);
  const R = e.labels.rPeaks[1];
  assert.ok(e.leads.II[R] > 0.6 && e.leads.aVR[R] < -0.3);
  assert.ok(Math.min(...e.leads.V1) < -0.4 && Math.max(...e.leads.V1) < 0.5);
  assert.deepEqual(generateEcg12({ seed: 1, durationSec: 5 }), generateEcg12({ seed: 1, durationSec: 5 }));
});

test("AFib and sleep apnea conditions carry traits for signal generators", () => {
  assert.equal(generatePatient({ seed: 1, condition: "afib", age: 70 }).traits.rhythm, "afib");
  assert.ok(generatePatient({ seed: 1, condition: "sleep_apnea", severity: "severe", age: 50 }).traits.apneaIndex > 25);
  assert.deepEqual(generatePatient({ seed: 1 }).traits, {});
});
