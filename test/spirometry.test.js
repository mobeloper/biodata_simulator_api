import test from "node:test";
import assert from "node:assert/strict";
import { runSignal } from "../engine/signals/registry.js";
import { signalsTable } from "../formatters/export/tables.js";
import { patientBundle } from "../formatters/fhir/bundle.js";
import { buildOru } from "../formatters/hl7v2/messages.js";

const run = (params) => runSignal("spirometry", { seed: 42, age: 45, sex: "female", heightCm: 165, ...params }).result;

test("spirometry: one reproducible expiration supplies both curves and all four metrics", () => {
  const r = run();
  assert.deepEqual(run(), r);
  assert.notDeepEqual(run({ seed: 7 }).volumeL, r.volumeL);
  assert.equal(r.synthetic, true);
  const { fs, volumeL, flowLps, metrics, labels } = r;
  assert.equal(volumeL.length, fs * r.durationSec + 1);
  assert.equal(flowLps.length, volumeL.length);
  assert.equal(volumeL[0], 0);
  assert.equal(flowLps[0], 0);
  assert.equal(flowLps.at(-1), 0);
  assert.equal(volumeL[fs], metrics.fev1L);
  assert.equal(volumeL.at(-1), metrics.fvcL);
  assert.equal(labels.oneSecondIndex, fs);
  assert.equal(flowLps[labels.peakFlowIndex], Math.max(...flowLps));
  assert.equal(metrics.pefLps, Math.max(...flowLps));
  assert.ok(Math.abs(metrics.fev1Fvc - metrics.fev1L / metrics.fvcL) < 0.00001);
  let integral = 0;
  for (let i = 1; i < volumeL.length; i++) {
    assert.ok(volumeL[i] >= volumeL[i - 1] && flowLps[i] >= 0);
    integral += (flowLps[i - 1] + flowLps[i]) / (2 * fs);
  }
  assert.ok(Math.abs(integral - metrics.fvcL) < 0.002);
});

test("spirometry: adult bounds, explicit height and age-dependent volumes", () => {
  assert.ok(run({ heightCm: 180 }).metrics.fvcL > run().metrics.fvcL);
  assert.ok(run({ age: 75 }).metrics.fev1L < run().metrics.fev1L);
  assert.ok(run({ sex: "male" }).metrics.fvcL > run().metrics.fvcL);
  for (const p of [{ age: 0 }, { age: 17 }, { age: 86 }, { heightCm: 90 }, { heightCm: "bad" }, { bronchodilator: "nope" }]) {
    assert.throws(() => run(p), RangeError);
  }
});

test("spirometry: obstruction lowers the ratio and scoops the descending limb across a seeded cohort", () => {
  // Relative flow at half the expired volume, independent of the overall scale.
  const mid = (r) => r.flowLps[r.volumeL.findIndex((v) => v >= r.metrics.fvcL / 2)] / r.metrics.pefLps;
  for (let seed = 0; seed < 40; seed++) {
    const p = { seed, sex: seed % 2 ? "male" : "female", age: 18 + seed * 17 % 68, heightCm: 149 + seed * 7 % 34 };
    const healthy = run(p);
    assert.ok(healthy.metrics.fev1Fvc > 0.7 && healthy.metrics.fev1Fvc < 1);
    for (const condition of ["copd", "asthma"]) {
      const pre = run({ ...p, condition });
      const post = run({ ...p, condition, bronchodilator: "post" });
      if (condition === "copd") assert.ok(pre.metrics.fev1Fvc < 0.7);
      assert.ok(pre.metrics.fev1Fvc < healthy.metrics.fev1Fvc);
      assert.ok(mid(pre) < mid(healthy));
      assert.ok(post.metrics.fev1L > pre.metrics.fev1L);
      assert.equal(post.labels.bronchodilator, "post");
    }
  }
});

test("spirometry: cohort export and both standards carry the paired samples and metrics", () => {
  const table = signalsTable("spirometry", { seed: 7, n: 2, mix: "copd:1" });
  const chunks = Array.from(table.chunks);
  assert.equal(chunks.length, 2);
  for (const rows of chunks) {
    assert.equal(rows.at(-1).volume_l, rows[0].fvc_l);
    assert.ok(rows[0].fev1_fvc < 0.7);
    assert.equal(Math.max(...rows.map((r) => r.flow_lps)), rows[0].pef_lps);
  }
  assert.throws(() => signalsTable("spirometry", { ageMin: 10 }), RangeError);
  const params = { signals: "spirometry", seed: 7, condition: "asthma", bronchodilator: "post" };
  const { metrics } = runSignal("spirometry", params).result;
  const obs = patientBundle(params).entry.map((e) => e.resource).find((r) => r.id.endsWith("-sig-spirometry"));
  assert.equal(obs.component.filter((c) => c.valueSampledData).length, 2);
  const fev1 = obs.component.find((c) => c.code.coding[0].code === "metric-fev1L");
  assert.ok(Math.abs(fev1.valueQuantity.value - metrics.fev1L) < 0.0001);
  const { er7 } = buildOru(params);
  assert.match(er7, /\|NA\|spirometry-flow\^/);
  assert.match(er7, /\|NA\|spirometry-volume\^/);
  assert.ok(er7.includes(`|${metrics.fev1L}|L^`));
});
