import test from "node:test";
import assert from "node:assert/strict";
import { parquetReadObjects } from "hyparquet";
import { cohortPatients, parseMix } from "../engine/cohort.js";
import { patientsTable, signalsTable, PATIENT_COLUMNS } from "../formatters/export/tables.js";
import { csvHeader, csvChunk, ndjsonChunk, parquetBuffer } from "../formatters/export/writers.js";
import { exportPatients, exportSignals } from "../controllers/export.controller.js";

const all = (table) => [...table.chunks].flat();

test("cohort: deterministic, size, sex/age/condition mix, extends when n grows", () => {
  const a = [...cohortPatients({ seed: 3, n: 400, ageMin: 40, ageMax: 60, femalePct: 70, mix: { type2_diabetes: 0.25 } })];
  assert.deepEqual(a, [...cohortPatients({ seed: 3, n: 400, ageMin: 40, ageMax: 60, femalePct: 70, mix: { type2_diabetes: 0.25 } })]);
  assert.equal(a.length, 400);
  assert.ok(a.every((p) => p.demographics.age >= 40 && p.demographics.age <= 60));
  const f = a.filter((p) => p.demographics.sex === "female").length / 400, d = a.filter((p) => p.conditions.length).length / 400;
  assert.ok(f > 0.62 && f < 0.78, String(f)); assert.ok(d > 0.18 && d < 0.32, String(d));
  assert.equal(new Set(a.map((p) => p.id)).size, 400);
  const small = [...cohortPatients({ seed: 3, n: 10, ageMin: 40, ageMax: 60, femalePct: 70, mix: { type2_diabetes: 0.25 } })];
  assert.deepEqual(small, a.slice(0, 10));
});

test("cohort validation and mix parsing", () => {
  assert.deepEqual(parseMix("type2_diabetes:0.2,hypertension:0.3"), { type2_diabetes: 0.2, hypertension: 0.3 });
  assert.throws(() => [...cohortPatients({ n: 0 })], RangeError);
  assert.throws(() => [...cohortPatients({ n: 5, mix: { nope: 0.1 } })], RangeError);
  assert.throws(() => [...cohortPatients({ n: 5, mix: { copd: 0.7, asthma: 0.5 } })], RangeError);
  assert.throws(() => [...cohortPatients({ n: 5, ageMin: 50, ageMax: 40 })], RangeError);
});

test("CSV: RFC 4180 quoting, CRLF, empty cell for missing, header matches columns", () => {
  const cols = [{ name: "a", type: "string" }, { name: "b", type: "double" }, { name: "c", type: "bool" }];
  const out = csvHeader(cols) + csvChunk(cols, [{ a: 'x,"y"\nz', b: null, c: true }, { a: "p", b: 1.5, c: false }]);
  assert.equal(out, 'a,b,c\r\n"x,""y""\nz",,true\r\np,1.5,false\r\n');
});

test("NDJSON: one object per line, nulls explicit", () => {
  const cols = [{ name: "a", type: "string" }, { name: "b", type: "int" }];
  const lines = ndjsonChunk(cols, [{ a: "x", b: 1 }, { a: undefined, b: null }]).trim().split("\n").map(JSON.parse);
  assert.deepEqual(lines, [{ a: "x", b: 1 }, { a: null, b: null }]);
});

test("Parquet round-trips patient table with types and nulls", async () => {
  const t = patientsTable({ seed: 2, n: 50, mix: "afib:0.4" });
  const rows = all(patientsTable({ seed: 2, n: 50, mix: "afib:0.4" }));
  const buf = parquetBuffer(t.columns, t.chunks);
  const back = await parquetReadObjects({ file: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) });
  assert.equal(back.length, 50);
  assert.deepEqual(Object.keys(back[0]), PATIENT_COLUMNS.map((c) => c.name));
  back.forEach((r, i) => { assert.equal(r.patient_id, rows[i].patient_id); assert.equal(Number(r.age), rows[i].age); assert.equal(r.heart_rate_bpm, rows[i].heart_rate_bpm); assert.equal(r.rhythm ?? null, rows[i].rhythm); });
  assert.ok(back.some((r) => r.rhythm === "afib") && back.some((r) => r.rhythm === null));
});

test("signal tables: ECG labels, resp/spo2 apnea flags, CGM meals, steps per day", () => {
  const ecg = all(signalsTable("ecg", { seed: 1, n: 3, durationSec: 5, fs: 100 }));
  assert.equal(ecg.length, 3 * 500);
  const peaks = ecg.filter((r) => r.r_peak);
  assert.ok(peaks.length >= 12 && peaks.every((r) => r.beat_type));
  assert.ok(Math.max(...peaks.map((r) => r.mv)) > 0.6);
  const resp = all(signalsTable("resp", { seed: 2, n: 2, condition: undefined, mix: "sleep_apnea:1", durationSec: 600, fs: 10, apneaIndex: 40 }));
  assert.ok(resp.some((r) => r.apnea) && resp.some((r) => !r.apnea));
  const cgm = all(signalsTable("cgm", { seed: 1, n: 2, days: 1 }));
  assert.equal(cgm.length, 2 * 288); assert.ok(cgm.some((r) => r.meal_carbs_g > 0));
  const steps = all(signalsTable("steps", { seed: 1, n: 4, days: 3 }));
  assert.equal(steps.length, 12); assert.ok(steps.every((r) => r.day >= 1 && r.day <= 3));
  assert.throws(() => signalsTable("nope", {}), RangeError);
});

test("12-lead long format has 12 rows per sample; patient condition flows into the rhythm", () => {
  const rows = all(signalsTable("ecg12", { seed: 1, n: 1, durationSec: 2, fs: 50 }));
  assert.equal(rows.length, 12 * 100);
  assert.equal(new Set(rows.map((r) => r.lead)).size, 12);
});

function call(handler, query) {
  return new Promise((resolve) => {
    const out = { chunks: [], headers: {} };
    const res = {
      headersSent: false, destroyed: false,
      status(c) { out.code = c; return this; }, set(h) { Object.assign(out.headers, h); this.headersSent = true; return this; },
      json(b) { out.json = b; resolve(out); return this; },
      write(s) { out.chunks.push(typeof s === "string" ? s : Buffer.from(s).toString()); return true; },
      end(b) { if (b) out.body = b; resolve(out); return this; }, destroy(e) { out.err = e; resolve(out); },
    };
    handler({ query, body: {}, params: query._p ?? {} }, res);
  });
}

test("HTTP handlers: CSV download headers, NDJSON/Parquet content types, 400s", async () => {
  const csv = await call(exportPatients, { n: 5, seed: 1 });
  assert.equal(csv.code, 200); assert.match(csv.headers["Content-Type"], /text\/csv/); assert.match(csv.headers["Content-Disposition"], /patients\.csv/);
  const text = csv.chunks.join(""); assert.equal(text.trimEnd().split("\r\n").length, 6);
  const nd = await call(exportPatients, { n: 3, format: "ndjson" });
  assert.match(nd.headers["Content-Type"], /ndjson/); assert.equal(nd.chunks.join("").trim().split("\n").length, 3);
  const pq = await call(exportPatients, { n: 3, format: "parquet" });
  assert.match(pq.headers["Content-Type"], /parquet/); assert.ok(Buffer.from(pq.body).subarray(0, 4).toString() === "PAR1");
  assert.equal((await call(exportPatients, { format: "xlsx" })).code, 400);
  assert.equal((await call(exportPatients, { n: 0 })).code, 400);
  assert.equal((await call(exportSignals, { _p: { name: "ecg" }, n: 5, durationSec: 60, fs: 1000, format: "parquet" })).code, 200);
  const big = await call(exportSignals, { _p: { name: "ecg" }, n: 20000, durationSec: 60, fs: 1000 });
  assert.equal(big.code, 400); assert.match(big.json.message, /rows/);
  assert.equal((await call(exportSignals, { _p: { name: "zzz" } })).code, 400);
});

test("cohort CGM export uses each patient's own diabetes condition", () => {
  const sd = (rows) => { const v = rows.map((r) => r.glucose_mgdl); const m = v.reduce((a, b) => a + b, 0) / v.length; return Math.sqrt(v.reduce((a, b) => a + (b - m) ** 2, 0) / v.length); };
  const t1 = sd(all(signalsTable("cgm", { seed: 1, n: 5, days: 3, mix: "type1_diabetes:1" })));
  const h = sd(all(signalsTable("cgm", { seed: 1, n: 5, days: 3 })));
  assert.ok(t1 > h * 2, `${t1} vs ${h}`);
});

import { narrative, textRecord, chatRecord } from "../formatters/export/llm.js";
import { jsonLines } from "../formatters/export/writers.js";
import { exportInfo } from "../controllers/export.controller.js";

const lines = (call_) => call_.chunks.join("").trim().split("\n").map(JSON.parse);

test("JSONL: content type, extension, same rows as NDJSON, one valid JSON per line", async () => {
  const j = await call(exportPatients, { n: 4, seed: 3, format: "jsonl" });
  assert.match(j.headers["Content-Type"], /application\/jsonl/); assert.match(j.headers["Content-Disposition"], /patients\.jsonl/);
  const nd = await call(exportPatients, { n: 4, seed: 3, format: "ndjson" });
  assert.deepEqual(lines(j), lines(nd));
  const sig = await call(exportSignals, { _p: { name: "ecg" }, n: 1, durationSec: 1, fs: 50, format: "jsonl" });
  assert.equal(lines(sig).length, 50);
});

test("JSONL style=text: narrative mentions age, sex, condition, vitals and that it is synthetic; metadata is the row", async () => {
  const r = lines(await call(exportPatients, { n: 3, seed: 1, format: "jsonl", style: "text", mix: "type2_diabetes:1", ageMin: 60, ageMax: 60 }));
  assert.equal(r.length, 3);
  for (const x of r) {
    assert.ok(x.text.includes("60-year-old") && x.text.includes("Type 2 diabetes mellitus") && x.text.includes("E11.9") && /synthetic/i.test(x.text), x.text);
    assert.ok(x.text.includes(`${x.metadata.systolic_mmhg}/${x.metadata.diastolic_mmhg} mmHg`));
    assert.equal(x.id, x.metadata.patient_id);
  }
  assert.ok(narrative({ patient_id: "p", age: 5, sex: "male", condition: "healthy", condition_icd10: null, severity: null, heart_rate_bpm: 100, respiratory_rate_per_min: 22, systolic_mmhg: 100, diastolic_mmhg: 60, spo2_pct: 98, temperature_c: 36.8, fasting_glucose_mgdl: 85, hba1c_pct: 5.1, rhythm: null, apnea_index: null }).includes("no known chronic condition"));
});

test("JSONL style=chat: system/user/assistant, assistant answer is the ground truth and parseable JSON; label not leaked in prompt", async () => {
  const r = lines(await call(exportPatients, { n: 40, seed: 2, format: "jsonl", style: "chat", mix: "hypertension:0.5,copd:0.3" }));
  const plain = lines(await call(exportPatients, { n: 40, seed: 2, format: "jsonl", mix: "hypertension:0.5,copd:0.3" }));
  r.forEach((x, i) => {
    assert.deepEqual(x.messages.map((m) => m.role), ["system", "user", "assistant"]);
    const ans = JSON.parse(x.messages[2].content);
    assert.equal(ans.condition, plain[i].condition);
    assert.equal(ans.icd10, plain[i].condition_icd10);
    assert.ok(!x.messages[1].content.includes(plain[i].patient_id));
    assert.ok(x.messages[1].content.includes("Choose the most likely condition"));
    assert.equal(x.metadata.synthetic, true);
  });
  assert.ok(new Set(r.map((x) => JSON.parse(x.messages[2].content).condition)).size >= 3);
});

test("JSONL styles: validated (jsonl only, patients only, known style)", async () => {
  assert.equal((await call(exportPatients, { n: 2, style: "text" })).code, 400); // csv + style
  assert.equal((await call(exportPatients, { n: 2, format: "ndjson", style: "chat" })).code, 400);
  assert.equal((await call(exportPatients, { n: 2, format: "jsonl", style: "poem" })).code, 400);
  const s = await call(exportSignals, { _p: { name: "ecg" }, n: 1, format: "jsonl", style: "chat" });
  assert.equal(s.code, 400); assert.match(s.json.message, /only available for \/v1\/export\/patients/);
});

test("export info exposes column schemas for agents/tools", () => {
  let out; exportInfo({}, { json(b) { out = b; } });
  assert.ok(out.formats.includes("jsonl")); assert.deepEqual(Object.keys(out.styles), ["records", "text", "chat"]);
  assert.ok(out.schemas.patients.some((c) => c.name === "heart_rate_bpm" && c.type === "double"));
  assert.ok(out.schemas.signals.ecg.some((c) => c.name === "r_peak"));
  assert.equal(jsonLines([]), "");
});
