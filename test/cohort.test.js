import test from "node:test";
import assert from "node:assert/strict";
import { buildCohort, cohorts } from "../controllers/cohort.controller.js";
import { cohortId } from "../engine/cohort.js";

const D = { seed: 5, n: 200, ageMin: 40, ageMax: 70, femalePct: 60, mix: "type2_diabetes:0.25,hypertension:0.25" };

test("json output: id, params, summary matches requested mix, patients deterministic", () => {
  const { body } = buildCohort(D);
  assert.match(body.id, /^cohort-[0-9a-f]{8}$/); assert.equal(body.synthetic, true);
  assert.equal(body.patients.length, 200); assert.equal(body.summary.n, 200);
  assert.ok(body.summary.age.min >= 40 && body.summary.age.max <= 70);
  assert.ok(Math.abs(body.summary.sex.female / 200 - 0.6) < 0.1);
  assert.ok(Math.abs((body.summary.conditions.type2_diabetes ?? 0) / 200 - 0.25) < 0.1);
  assert.ok(body.summary.vitalsMean.systolic.mean > 100);
  assert.deepEqual(buildCohort(D).body, body);
  assert.equal(cohortId(body.params), body.id);
  assert.notEqual(buildCohort({ ...D, seed: 6 }).body.id, body.id);
});

test("object mix in a POST body works like the string form", () => {
  const a = buildCohort({ n: 20, seed: 1, mix: { copd: 0.5 } }).body, b = buildCohort({ n: 20, seed: 1, mix: "copd:0.5" }).body;
  assert.deepEqual(a.patients, b.patients);
});

test("FHIR bundle: one Patient per cohort member, all tagged, unique ids, searchable by subject", () => {
  const { type, body } = buildCohort({ ...D, n: 12, output: "fhir" });
  assert.match(type, /fhir\+json/); assert.equal(body.type, "collection");
  const r = body.entry.map((e) => e.resource);
  assert.equal(r.filter((x) => x.resourceType === "Patient").length, 12);
  assert.equal(new Set(r.map((x) => `${x.resourceType}/${x.id}`)).size, r.length);
  r.forEach((x) => assert.ok(x.meta.security.some((s) => s.code === "HTEST")));
  const known = new Set(r.filter((x) => x.resourceType === "Patient").map((x) => `Patient/${x.id}`));
  r.filter((x) => x.subject).forEach((x) => assert.ok(known.has(x.subject.reference)));
});

test("FHIR with signals: per-patient signals use the patient's own condition; NDJSON one resource per line", () => {
  const { body } = buildCohort({ seed: 1, n: 4, output: "fhir", signals: "ecg", durationSec: 2, fs: 100, mix: "afib:1" });
  const ecgs = body.entry.map((e) => e.resource).filter((x) => x.id.endsWith("-ecg"));
  assert.equal(ecgs.length, 4);
  const nd = buildCohort({ seed: 1, n: 3, output: "fhir-ndjson" });
  assert.match(nd.type, /ndjson/);
  const lines = nd.body.trim().split("\n").map(JSON.parse);
  assert.equal(lines.filter((x) => x.resourceType === "Patient").length, 3);
});

test("HL7 batch: FHS/BHS ... BTS/FTS wrapping N messages; oru works; signals need oru", () => {
  const { type, body } = buildCohort({ seed: 2, n: 5, output: "hl7", mix: "afib:1" });
  assert.match(type, /hl7-v2/);
  assert.ok(body.startsWith("FHS|^~\\&|") && body.split("\r").some((l) => l.startsWith("BHS|")));
  assert.equal(body.split("\r").filter((l) => l.startsWith("MSH|")).length, 5);
  assert.equal(body.split("\r").find((l) => l.startsWith("BTS|")), "BTS|5");
  assert.ok(body.trimEnd().split("\r").at(-1).startsWith("FTS|"));
  assert.equal(body.split("\r").filter((l) => l.startsWith("DG1|")).length, 5);
  const oru = buildCohort({ seed: 2, n: 3, output: "hl7", message: "oru", signals: "spo2", durationSec: 5 }).body;
  assert.equal(oru.split("\r").filter((l) => l.startsWith("MSH|ORU") || /^MSH\|\^~\\&\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|[^|]*\|\|ORU/.test(l)).length, 3);
  assert.throws(() => buildCohort({ n: 2, output: "hl7", signals: "ecg" }), RangeError);
});

test("caps and validation give clear errors", () => {
  assert.throws(() => buildCohort({ n: 1001 }), /inline limit of 1000/);
  assert.throws(() => buildCohort({ n: 26, output: "fhir", signals: "ecg" }), /with signals/);
  assert.throws(() => buildCohort({ n: 5, signals: "ecg" }), /output=fhir/);
  assert.throws(() => buildCohort({ n: 5, output: "xml" }), RangeError);
  assert.throws(() => buildCohort({ n: 5, mix: "nope:0.1" }), RangeError);
  assert.throws(() => buildCohort({ n: 5, output: "fhir", date: "x" }), RangeError);
});

test("HTTP handler sets content type and synthetic header; 400 on bad input", () => {
  const run = (body, query = {}) => { const out = { headers: {} }; const res = { status(c) { out.code = c; return this; }, type(t) { out.type = t; return this; }, set(k, v) { out.headers[k] = v; return this; }, send(b) { out.body = b; return this; }, json(b) { out.json = b; return this; } };
    cohorts({ body, query, protocol: "http", get: () => "h" }, res); return out; };
  const ok = run({ n: 3, seed: 1 });
  assert.equal(ok.code, 200); assert.match(ok.type, /json/); assert.equal(ok.headers["X-Synthetic-Data"], "true");
  assert.equal(JSON.parse(ok.body).patients.length, 3);
  assert.equal(run({ n: -1 }).code, 400);
  assert.equal(run({}, { n: "2", output: "fhir" }).code, 200);
});
