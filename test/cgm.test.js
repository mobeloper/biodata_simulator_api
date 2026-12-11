import test from "node:test";
import assert from "node:assert/strict";
import { generateCgm } from "../engine/signals/cgm.js";

const m = (condition, extra = {}) => generateCgm({ seed: 5, condition, days: 14, ...extra }).metrics;

test("deterministic, 5-min sampling, one day = 288 points", () => {
  const a = generateCgm({ seed: 2 });
  assert.deepEqual(a, generateCgm({ seed: 2 }));
  assert.equal(a.values.length, 288);
  assert.ok(a.values.every((v) => v >= 40 && v <= 400));
});

test("healthy is in range; T2D is higher; T1D is most variable", () => {
  const h = m("healthy"), t2 = m("type2_diabetes"), t1 = m("type1_diabetes");
  assert.ok(h.timeInRangePct > 95 && h.meanMgdl > 85 && h.meanMgdl < 115, JSON.stringify(h));
  assert.ok(t2.meanMgdl > h.meanMgdl + 40 && t2.timeAbove180Pct > h.timeAbove180Pct, JSON.stringify(t2));
  assert.ok(t1.cvPct > h.cvPct + 8, JSON.stringify(t1));
});

test("meals raise glucose after eating", () => {
  const r = generateCgm({ seed: 1, days: 1, meals: [{ tMin: 600, carbsG: 80 }] });
  const at = (min) => r.values[min / 5];
  assert.ok(at(660) > at(590) + 15);
});

test("dropout yields nulls; rejects bad input", () => {
  assert.ok(generateCgm({ seed: 1, dropoutRate: 0.3 }).values.some((v) => v === null));
  assert.throws(() => generateCgm({ condition: "x" }), RangeError);
  assert.throws(() => generateCgm({ days: 100 }), RangeError);
});
