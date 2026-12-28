import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { parquetReadObjects } from "hyparquet";
import { createMcpServer } from "../mcp/server.js";
import { previewShape } from "../mcp/shape.js";

async function connect(opts = {}) {
  const server = createMcpServer(opts);
  const client = new Client({ name: "test-client", version: "0.0.0" });
  const [a, b] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(a), client.connect(b)]);
  return { client, close: () => Promise.all([client.close(), server.close()]) };
}
const call = async (client, name, args = {}) => {
  const r = await client.callTool({ name, arguments: args });
  return { ...r, json: r.isError ? null : JSON.parse(r.content[0].text), text: r.content[0].text };
};

test("tools are listed with descriptions, schemas and read-only annotations", async () => {
  const { client, close } = await connect();
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  for (const n of ["list_capabilities", "generate_patient", "generate_signal", "generate_cohort", "generate_fhir_bundle", "generate_hl7_message", "export_dataset_file"]) assert.ok(names.includes(n), n);
  tools.forEach((t) => { assert.ok(t.description.length > 30, t.name); assert.equal(t.inputSchema.type, "object"); });
  assert.equal(tools.find((t) => t.name === "generate_patient").annotations.readOnlyHint, true);
  assert.equal(tools.find((t) => t.name === "export_dataset_file").annotations.readOnlyHint, false);
  const sig = tools.find((t) => t.name === "generate_signal").inputSchema.properties;
  assert.ok(sig.signal.enum.includes("ecg12") && sig.rhythm.enum.includes("vtach") && sig.condition.enum.includes("sleep_apnea"));
  await close();
});

test("list_capabilities, generate_patient (deterministic) and input validation errors", async () => {
  const { client, close } = await connect();
  const caps = (await call(client, "list_capabilities")).json;
  assert.ok(caps.conditions.afib.traits.rhythm === "afib" && caps.signals.ecg && caps.standards.fhir.startsWith("R4"));
  const a = (await call(client, "generate_patient", { seed: 1, age: 60, sex: "female", condition: "type2_diabetes" })).json;
  const b = (await call(client, "generate_patient", { seed: 1, age: 60, sex: "female", condition: "type2_diabetes" })).json;
  assert.deepEqual(a, b); assert.equal(a.synthetic, true); assert.equal(a.vitals.heartRate.loinc, "8867-4");
  const bad = await client.callTool({ name: "generate_patient", arguments: { age: 500 } });
  assert.equal(bad.isError, true);
  const bad2 = await client.callTool({ name: "generate_patient", arguments: { condition: "nope" } });
  assert.equal(bad2.isError, true);
  await close();
});

test("spirometry preview keeps matched curves and the full-manoeuvre metrics", async () => {
  const { client, close } = await connect();
  try {
    const { signal } = (await call(client, "generate_signal", {
      signal: "spirometry", seed: 1, age: 55, height_cm: 168, condition: "copd", bronchodilator: "post", max_samples: 8,
    })).json;
    assert.equal(signal.heightCm, 168);
    assert.equal(signal.labels.bronchodilator, "post");
    assert.equal(signal.volumeL.length, 8);
    assert.equal(signal.flowLps.length, 8);
    assert.ok(signal.metrics.fev1Fvc < 0.7);
  } finally { await close(); }
});

test("generate_signal returns a short preview with stats, labels and a truncation note; max_samples controls it", async () => {
  const { client, close } = await connect();
  const r = (await call(client, "generate_signal", { signal: "ecg", seed: 1, duration_sec: 10, fs: 250, rhythm: "afib" })).json;
  assert.equal(r.rhythm, "afib"); assert.equal(r.samples.length, 100);
  assert.equal(r._truncated.samples.total, 2500); assert.ok(r._stats.samples.max > 0.6);
  assert.ok(r.labels.rPeaks.length > 5);
  const stats = (await call(client, "generate_signal", { signal: "ecg", seed: 1, duration_sec: 10, fs: 250, max_samples: 0 })).json;
  assert.equal(stats.samples.length, 0);
  const more = (await call(client, "generate_signal", { signal: "ecg", seed: 1, duration_sec: 10, fs: 250, max_samples: 1000 })).json;
  assert.equal(more.samples.length, 1000);
  const small = (await call(client, "generate_signal", { signal: "spo2", seed: 1, duration_sec: 30, max_samples: 100 })).json;
  assert.equal(small._truncated, undefined);
  await close();
});

test("generate_signal follows the patient: AFib condition gives AFib ECG; hrv metrics shared", async () => {
  const { client, close } = await connect();
  const r = (await call(client, "generate_signal", { signal: "ecg", seed: 3, age: 70, sex: "male", condition: "afib", duration_sec: 5, fs: 100 })).json;
  assert.equal(r.signal.rhythm, "afib"); assert.equal(r.patient.conditions[0].code, "afib");
  const hrv = (await call(client, "generate_signal", { signal: "hrv", seed: 3, rhythm: "afib", duration_sec: 120 })).json;
  assert.ok(hrv.metrics.sdnnMs > 100);
  const cgm = (await call(client, "generate_signal", { signal: "cgm", seed: 1, condition: "type2_diabetes", days: 2 })).json;
  assert.equal(cgm.signal.values.length, 100); assert.ok(cgm.signal.metrics.meanMgdl > 140);
  await close();
});

test("generate_signal reports engine errors and oversized results as tool errors, not crashes", async () => {
  const { client, close } = await connect();
  const e1 = await client.callTool({ name: "generate_signal", arguments: { signal: "ecg", fs: 5 } });
  assert.equal(e1.isError, true); assert.match(e1.content[0].text, /fs must be/);
  const e2 = await client.callTool({ name: "generate_signal", arguments: { signal: "ecg12", duration_sec: 30, fs: 500, max_samples: 20000 } });
  assert.equal(e2.isError, true); assert.match(e2.content[0].text, /characters/);
  await close();
});

test("generate_cohort: summary matches request, limited patients, deterministic id", async () => {
  const { client, close } = await connect();
  const r = (await call(client, "generate_cohort", { n: 300, seed: 5, age_min: 40, age_max: 60, female_pct: 70, mix: { type2_diabetes: 0.3 }, patient_limit: 3 })).json;
  assert.equal(r.patients.length, 3); assert.equal(r.patientsTotal, 300); assert.equal(r.summary.n, 300);
  assert.ok(r.summary.age.min >= 40 && r.summary.age.max <= 60);
  assert.ok(Math.abs(r.summary.sex.female / 300 - 0.7) < 0.1);
  assert.match(r.id, /^cohort-/);
  const bad = await client.callTool({ name: "generate_cohort", arguments: { n: 5, mix: { nope: 0.5 } } });
  assert.equal(bad.isError, true);
  await close();
});

test("generate_fhir_bundle and generate_hl7_message", async () => {
  const { client, close } = await connect();
  const b = (await call(client, "generate_fhir_bundle", { seed: 1, age: 60, sex: "female", condition: "type2_diabetes", signals: ["ecg"], duration_sec: 2, fs: 100 })).json;
  assert.equal(b.resourceType, "Bundle");
  const rs = b.entry.map((e) => e.resource);
  assert.ok(rs.some((r) => r.resourceType === "Condition") && rs.some((r) => r.id.endsWith("-ecg")));
  assert.ok(rs.every((r) => r.meta.security.some((s) => s.code === "HTEST")));
  const idx = (await call(client, "generate_fhir_bundle", { seed: 1, condition: "afib", resource_index_only: true })).json;
  assert.equal(idx.total, 9); assert.ok(idx.resources.every((x) => x.resourceType && x.id));
  const adt = (await call(client, "generate_hl7_message", { type: "adt", event: "A04", seed: 1, condition: "hypertension" })).json;
  assert.ok(adt.segments[0].startsWith("MSH|^~\\&|") && adt.segments.some((s) => s.startsWith("DG1|")));
  assert.equal(adt.segments[0].split("|")[8], "ADT^A04^ADT_A01");
  const oru = (await call(client, "generate_hl7_message", { type: "oru", seed: 1, signals: ["spo2"], duration_sec: 5 })).json;
  assert.ok(oru.segments.filter((s) => s.startsWith("OBX|")).length >= 9);
  await close();
});

test("export_dataset_file writes inside the output dir only; CSV, JSONL chat and Parquet verified", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "biodata-mcp-"));
  const { client, close } = await connect({ outputDir: dir });
  const csv = (await call(client, "export_dataset_file", { dataset: "patients", format: "csv", n: 25, seed: 1 })).json;
  assert.equal(path.dirname(csv.path), path.resolve(dir)); assert.equal(csv.rows, 25);
  assert.equal(fs.readFileSync(csv.path, "utf8").trim().split("\r\n").length, 26);
  const evil = (await call(client, "export_dataset_file", { dataset: "patients", format: "csv", n: 2, file_name: "../../etc/passwd" })).json;
  assert.equal(path.dirname(evil.path), path.resolve(dir)); assert.ok(!evil.path.includes(".."));
  const chat = (await call(client, "export_dataset_file", { dataset: "patients", format: "jsonl", style: "chat", n: 5, seed: 2, mix: { copd: 1 } })).json;
  const lines = fs.readFileSync(chat.path, "utf8").trim().split("\n").map(JSON.parse);
  assert.equal(lines.length, 5); assert.equal(JSON.parse(lines[0].messages[2].content).condition, "copd");
  const pq = (await call(client, "export_dataset_file", { dataset: "ecg", format: "parquet", n: 3, seed: 1, duration_sec: 5, fs: 100, mix: { afib: 1 } })).json;
  assert.equal(pq.rows, 1500); assert.ok(pq.columns.includes("r_peak"));
  const buf = fs.readFileSync(pq.path);
  const rows = await parquetReadObjects({ file: buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength) });
  assert.equal(rows.length, 1500); assert.ok(rows.some((r) => r.r_peak === true));
  const e1 = await client.callTool({ name: "export_dataset_file", arguments: { dataset: "ecg", format: "csv", n: 20000, duration_sec: 60, fs: 1000 } });
  assert.equal(e1.isError, true); assert.match(e1.content[0].text, /rows/);
  const e2 = await client.callTool({ name: "export_dataset_file", arguments: { dataset: "ecg", format: "csv", style: "chat", n: 2 } });
  assert.equal(e2.isError, true);
  await close(); fs.rmSync(dir, { recursive: true, force: true });
});

test("file export tool is absent when disabled (remote/HTTP mode)", async () => {
  const { client, close } = await connect({ allowFileExport: false });
  assert.ok(!(await client.listTools()).tools.some((t) => t.name === "export_dataset_file"));
  await close();
});

test("resources and prompt", async () => {
  const { client, close } = await connect();
  const { resources } = await client.listResources();
  assert.deepEqual(resources.map((r) => r.uri).sort(), ["biodata://capabilities", "biodata://openapi", "biodata://schemas/export"]);
  const spec = JSON.parse((await client.readResource({ uri: "biodata://openapi" })).contents[0].text);
  assert.equal(spec.openapi, "3.1.0");
  const schemas = JSON.parse((await client.readResource({ uri: "biodata://schemas/export" })).contents[0].text);
  assert.ok(schemas.signals.ecg.some((c) => c.name === "r_peak"));
  const p = await client.getPrompt({ name: "build_test_dataset", arguments: { goal: "AFib detection" } });
  assert.match(p.messages[0].content.text, /AFib detection/);
  assert.match(client.getInstructions(), /SYNTHETIC/);
  await close();
});

test("previewShape unit: truncation bookkeeping", () => {
  const o = previewShape({ a: Array.from({ length: 10 }, (_, i) => i), b: [1, 2], c: "x" }, 3);
  assert.deepEqual(o.a, [0, 1, 2]); assert.deepEqual(o.b, [1, 2]); assert.deepEqual(o._truncated, { a: { total: 10, shown: 3 } });
  assert.equal(o._stats.a.max, 9);
  assert.equal(previewShape({ a: [1] }, 3)._truncated, undefined);
});
