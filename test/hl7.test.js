import test from "node:test";
import assert from "node:assert/strict";
import { buildAdt, buildOru, buildAck } from "../formatters/hl7v2/messages.js";
import { parse, field, esc, unesc, ts, mllpFrame } from "../formatters/hl7v2/er7.js";
import { createMllpListener, sendMllp, unframe } from "../formatters/hl7v2/mllp.js";
import { adt } from "../controllers/hl7.controller.js";

const P = { seed: 1, age: 60, sex: "female", condition: "type2_diabetes" };
const seg = (er7, id) => parse(er7).filter((s) => s.id === id);

test("ADT^A01: MSH metadata, PID, PV1, DG1 with ICD-10-CM, synthetic marking", () => {
  const { er7 } = buildAdt(P);
  assert.ok(er7.endsWith("\r") && !er7.includes("\n"));
  const msh = seg(er7, "MSH")[0];
  assert.equal(field(msh, 2), "^~\\&");
  assert.equal(field(msh, 9), "ADT^A01^ADT_A01");
  assert.equal(field(msh, 11), "T"); // processing id: test
  assert.equal(field(msh, 12), "2.5.1");
  assert.equal(field(seg(er7, "EVN")[0], 1), "A01");
  const pid = seg(er7, "PID")[0];
  assert.equal(field(pid, 8), "F"); assert.match(field(pid, 7), /^\d{8}$/); assert.match(field(pid, 3), /^synthetic-\d+\^\^\^SYNTHETIC\^MR$/);
  assert.equal(field(seg(er7, "PV1")[0], 2), "I");
  assert.match(field(seg(er7, "PV1")[0], 44), /^\d{14}\+0000$/);
  assert.match(field(seg(er7, "DG1")[0], 3), /^E11\.9\^Type 2 diabetes mellitus\^I10C$/);
  assert.match(field(seg(er7, "ZSY")[0], 2), /SYNTHETIC/);
  assert.equal(seg(buildAdt({ ...P, zsy: "false" }).er7, "ZSY").length, 0);
});

test("ADT events: A03 has no DG1; A04 defaults to outpatient; invalid event rejected", () => {
  assert.equal(seg(buildAdt({ ...P, event: "A03" }).er7, "DG1").length, 0);
  assert.equal(field(seg(buildAdt({ ...P, event: "A04" }).er7, "PV1")[0], 2), "O");
  assert.equal(field(seg(buildAdt({ ...P, event: "a08" }).er7, "MSH")[0], 9), "ADT^A08^ADT_A01");
  assert.throws(() => buildAdt({ ...P, event: "A99" }), RangeError);
  assert.throws(() => buildAdt({ ...P, patientClass: "X" }), RangeError);
});

test("ORU^R01: OBX vitals have LOINC, UCUM, range and abnormal flags; set IDs sequential", () => {
  const { er7 } = buildOru(P);
  const obx = seg(er7, "OBX");
  assert.equal(obx.length, 11); // 8 vitals + LDL, HDL, triglycerides
  obx.forEach((o, i) => assert.equal(field(o, 1), String(i + 1)));
  const hr = obx.find((o) => field(o, 3).startsWith("8867-4"));
  assert.equal(field(hr, 2), "NM"); assert.match(field(hr, 6), /^\/min\^beats\/minute\^UCUM$/); assert.match(field(hr, 7), /^\d+(\.\d)?-\d+(\.\d)?$/);
  assert.equal(field(hr, 11), "F");
  const glucose = obx.find((o) => field(o, 3).startsWith("1558-6"));
  assert.equal(field(glucose, 8), "H"); // diabetic fasting glucose above 99
  assert.equal(field(seg(buildOru({ seed: 1, age: 30, sex: "male" }).er7, "OBX").find((o) => field(o, 3).startsWith("1558-6")), 8), "N");
  assert.equal(field(seg(er7, "OBR")[0], 4).split("^")[2], "LN");
});

test("ORU signals: waveform OBX type NA with sample count; 12-lead uses sub-IDs; NTE has sampling rate", () => {
  const { er7 } = buildOru({ ...P, signals: "ecg,ecg12,steps", durationSec: 2, fs: 100, days: 2 });
  const ecg = seg(er7, "OBX").find((o) => field(o, 3).startsWith("ecg^"));
  assert.equal(field(ecg, 2), "NA"); assert.equal(field(ecg, 5).split("^").length, 200);
  const leads = seg(er7, "OBX").filter((o) => field(o, 3).startsWith("ecg12^"));
  assert.deepEqual(leads.map((o) => field(o, 4)), ["I", "II", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"]);
  assert.ok(seg(er7, "NTE").some((n) => /Sampling rate 100 Hz/.test(field(n, 3))));
  const steps = seg(er7, "OBX").filter((o) => field(o, 3).startsWith("55423-8"));
  assert.equal(steps.length, 2);
  assert.equal(seg(er7, "OBR").length, 4);
});

test("deterministic, and consistent with the FHIR output for the same params", async () => {
  assert.equal(buildOru(P).er7, buildOru(P).er7);
  const { patientBundle } = await import("../formatters/fhir/bundle.js");
  const fhirPatient = patientBundle(P).entry[0].resource;
  const pid = seg(buildAdt(P).er7, "PID")[0];
  assert.equal(field(pid, 7), fhirPatient.birthDate.replace(/-/g, ""));
  assert.ok(field(pid, 3).startsWith(fhirPatient.id));
});

test("escaping round-trips reserved characters; timestamps are UTC", () => {
  const raw = "a|b^c~d\\e&f";
  assert.equal(unesc(esc(raw)), raw);
  assert.ok(!/[|^~&]/.test(esc(raw).replace(/\\[FSRET]\\/g, "")));
  assert.equal(ts("2026-03-04T05:06:07Z"), "20260304050607+0000");
  assert.throws(() => ts("nope"), RangeError);
});

test("ACK: AA with original control id; AE for garbage", () => {
  const msg = buildOru(P).er7;
  const ack = parse(buildAck(msg));
  assert.equal(field(ack[0], 9).split("^")[0], "ACK");
  assert.equal(field(ack[1], 1), "AA");
  assert.equal(field(ack[1], 2), field(parse(msg)[0], 10));
  assert.equal(field(parse(buildAck("garbage"))[1], 1), "AE");
});

test("MLLP framing and a listener round-trip with a generated message", async () => {
  const framed = mllpFrame("MSH|^~\\&|A\r");
  assert.equal(framed[0], 0x0b);
  assert.deepEqual(unframe(Buffer.concat([framed, framed.subarray(0, 4)])).messages, ["MSH|^~\\&|A\r"]);
  const received = [];
  const server = await createMllpListener({ port: 0, onMessage: (m) => received.push(m) });
  try {
    const { er7 } = buildAdt(P);
    const ack = await sendMllp(er7, { port: server.address().port });
    assert.equal(received.length, 1); assert.equal(received[0], er7);
    assert.equal(field(parse(ack)[1], 1), "AA");
    assert.equal(field(parse(ack)[1], 2), field(parse(er7)[0], 10));
  } finally { server.close(); }
});

test("HTTP handler: ER7 content type, JSON format option, 400 on bad input", () => {
  const run = (query) => {
    let out = {};
    const res = { status(c) { out.code = c; return this; }, type(t) { out.type = t; return this; }, send(b) { out.body = b; return this; }, json(b) { out.json = b; return this; } };
    adt({ query, body: {} }, res);
    return out;
  };
  const ok = run({ seed: 1 });
  assert.equal(ok.code, 200); assert.match(ok.type, /hl7-v2\+er7/); assert.ok(ok.body.startsWith("MSH|"));
  assert.ok(Array.isArray(run({ seed: 1, _format: "json" }).json.segments));
  assert.equal(run({ event: "Z9" }).code, 400);
});
