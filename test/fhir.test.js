import test from "node:test";
import assert from "node:assert/strict";
import { patientBundle, patientSearchset, toNdjson, parseSignals } from "../formatters/fhir/bundle.js";
import { capabilityStatement } from "../formatters/fhir/capability.js";
import { generate } from "../controllers/fhir.controller.js";

const BASE = "http://test/fhir";
const bundle = (p = {}) => patientBundle({ seed: 1, age: 60, sex: "female", condition: "type2_diabetes", ...p }, { baseUrl: BASE });
const resources = (b) => b.entry.map((e) => e.resource);

test("bundle structure: Patient, Condition with SNOMED+ICD-10, vitals with LOINC and UCUM", () => {
  const b = bundle();
  assert.equal(b.resourceType, "Bundle"); assert.equal(b.type, "collection");
  const r = resources(b);
  const patient = r.find((x) => x.resourceType === "Patient");
  assert.equal(patient.gender, "female");
  assert.match(patient.birthDate, /^\d{4}-\d{2}-\d{2}$/);
  const cond = r.find((x) => x.resourceType === "Condition");
  assert.deepEqual(cond.code.coding.map((c) => c.system), ["http://snomed.info/sct", "http://hl7.org/fhir/sid/icd-10-cm"]);
  const obs = r.filter((x) => x.resourceType === "Observation");
  const hr = obs.find((o) => o.code.coding[0].code === "8867-4");
  assert.equal(hr.valueQuantity.code, "/min"); assert.equal(hr.valueQuantity.system, "http://unitsofmeasure.org");
  const bp = obs.find((o) => o.code.coding[0].code === "85354-9");
  assert.deepEqual(bp.component.map((c) => c.code.coding[0].code), ["8480-6", "8462-4"]);
  obs.filter((o) => o.category[0].coding[0].code !== "exam").forEach((o) => assert.match(o.code.coding[0].code, /^\d{1,5}-\d$/));
});

test("every resource is tagged HTEST + synthetic; ids unique; references resolve", () => {
  const b = bundle({ signals: "ecg,cgm,hrv" });
  const r = resources(b);
  r.forEach((x) => {
    assert.ok(x.meta.security.some((s) => s.code === "HTEST"), x.id);
    assert.ok(x.meta.tag.some((t) => t.code === "synthetic"), x.id);
    assert.ok(x.id && /^[A-Za-z0-9\-.]{1,64}$/.test(x.id), x.id);
  });
  assert.equal(new Set(r.map((x) => `${x.resourceType}/${x.id}`)).size, r.length);
  const known = new Set(r.map((x) => `${x.resourceType}/${x.id}`));
  r.filter((x) => x.subject).forEach((x) => assert.ok(known.has(x.subject.reference), x.subject.reference));
  b.entry.forEach((e) => assert.equal(e.fullUrl, `${BASE}/${e.resource.resourceType}/${e.resource.id}`));
  r.filter((x) => x.resourceType === "Observation").forEach((o) => assert.equal(o.status, "final"));
});

test("SampledData: period in ms, dimensions, token count equals sample count; dropouts as E", () => {
  const b = bundle({ signals: "ecg,cgm", durationSec: 4, fs: 100, dropoutRate: 0.5 });
  const ecg = resources(b).find((x) => x.id.endsWith("-ecg"));
  assert.equal(ecg.valueSampledData.period, 10); assert.equal(ecg.valueSampledData.dimensions, 1);
  assert.equal(ecg.valueSampledData.data.split(" ").length, 400);
  assert.equal(ecg.valueSampledData.origin.code, "mV");
  const cgm = resources(b).find((x) => x.id.endsWith("-cgm"));
  assert.equal(cgm.valueSampledData.period, 300000);
  assert.ok(cgm.valueSampledData.data.includes("E"));
  assert.equal(cgm.valueSampledData.data.split(" ").length, 288);
});

test("12-lead uses one component per lead; accel uses x/y/z; steps use LOINC 55423-8", () => {
  const r = resources(bundle({ signals: "ecg12,accel,steps", durationSec: 3, fs: 100, days: 2 }));
  assert.equal(r.find((x) => x.id.endsWith("-ecg12")).component.length, 12);
  assert.equal(r.find((x) => x.id.endsWith("-accel")).component.length, 3);
  const steps = r.filter((x) => x.id.includes("-steps-day"));
  assert.equal(steps.length, 2); assert.equal(steps[0].code.coding[0].code, "55423-8");
});

test("deterministic for same params; condition and rhythm flow into signals", () => {
  assert.deepEqual(bundle({ signals: "ecg" }), bundle({ signals: "ecg" }));
  const af = resources(bundle({ condition: "afib", age: 70, signals: "ecg" }));
  assert.ok(af.find((x) => x.resourceType === "Condition").code.text.includes("fibrillation"));
});

test("searchset, ndjson, capability statement, validation", () => {
  const s = patientSearchset({ seed: 5, _count: 3, sex: "male" }, { baseUrl: BASE });
  assert.equal(s.type, "searchset"); assert.equal(s.total, 3);
  assert.ok(s.entry.every((e) => e.resource.gender === "male"));
  const lines = toNdjson(bundle()).trim().split("\n");
  assert.equal(lines.length, bundle().entry.length); lines.forEach((l) => JSON.parse(l));
  const cs = capabilityStatement(BASE);
  assert.equal(cs.fhirVersion, "4.0.1"); assert.equal(cs.rest[0].mode, "server");
  assert.throws(() => parseSignals("ecg,nope"), RangeError);
  assert.throws(() => bundle({ date: "not-a-date" }), RangeError);
});

test("$generate handler returns OperationOutcome with 400 on bad input", () => {
  let out;
  const res = { status(c) { out = { code: c }; return this; }, type(t) { out.type = t; return this; }, send(b) { out.body = JSON.parse(b); return this; } };
  const req = { query: { condition: "nope" }, body: {}, protocol: "http", get: (h) => (h === "host" ? "h" : undefined) };
  generate(req, res);
  assert.equal(out.code, 400); assert.equal(out.body.resourceType, "OperationOutcome");
  assert.match(out.type, /fhir\+json/);
});

test("$generate returns JSON by default and NDJSON only when asked", () => {
  const run = (query, accept) => {
    let out;
    const res = { status(c) { out = { code: c }; return this; }, type(t) { out.type = t; return this; }, send(b) { out.body = b; return this; } };
    generate({ query, body: {}, protocol: "http", get: (h) => (h === "host" ? "h" : h === "accept" ? accept : undefined) }, res);
    return out;
  };
  assert.match(run({ seed: 1 }, "*/*").type, /fhir\+json/);
  assert.match(run({ seed: 1 }, "application/fhir+ndjson").type, /ndjson/);
  assert.match(run({ seed: 1, _format: "ndjson" }, "*/*").type, /ndjson/);
});

test("SpO2 carries LOINC 2708-6 (required by the FHIR oxygensat profile) plus 59408-5", () => {
  const spo2 = resources(bundle()).find((o) => o.id === `${resources(bundle())[0].id}-spo2`);
  assert.deepEqual(spo2.code.coding.map((c) => c.code), ["2708-6", "59408-5"]);
  assert.ok(spo2.meta.profile.includes("http://hl7.org/fhir/StructureDefinition/oxygensat"));
});

test("no duplicate ids or fullUrls for any combination of signals, including bp and spo2 (bdl-7)", () => {
  const all = "ecg,ecg12,ppg,hrv,bp,cgm,resp,spo2,accel,steps,eeg";
  for (const signals of [all, "bp", "spo2", "bp,spo2", "steps"]) {
    const b = bundle({ signals, durationSec: 5, days: 2 });
    const urls = b.entry.map((e) => e.fullUrl), ids = b.entry.map((e) => `${e.resource.resourceType}/${e.resource.id}`);
    assert.equal(new Set(urls).size, urls.length, `duplicate fullUrl for signals=${signals}`);
    assert.equal(new Set(ids).size, ids.length, `duplicate id for signals=${signals}`);
    b.entry.forEach((e) => assert.match(e.resource.id, /^[A-Za-z0-9\-.]{1,64}$/));
  }
  // vitals keep their ids; signals are namespaced
  const r = resources(bundle({ signals: "bp,spo2" }));
  assert.ok(r.some((x) => x.id.endsWith("-sig-bp")) && r.some((x) => x.id.endsWith("-bp") && !x.id.includes("-sig-")));
});
