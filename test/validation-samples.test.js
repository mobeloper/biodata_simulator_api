import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { execFileSync } from "node:child_process";

// Guards the inputs to the external validators (validation/run.sh): enough variety, well-formed, and the
// negative controls exist. The validators themselves (Java) run in CI: .github/workflows/validate-standards.yml
const out = fs.mkdtempSync(path.join(os.tmpdir(), "biodata-samples-"));
execFileSync("node", ["validation/generate-samples.js", out], { stdio: "pipe" });
const list = (dir, ext) => fs.readdirSync(path.join(out, dir)).filter((f) => f.endsWith(ext));

test("FHIR samples: every condition and signal covered, valid JSON, tagged synthetic", () => {
  const files = list("fhir", ".json");
  assert.ok(files.length >= 25, String(files.length));
  for (const c of ["afib", "sleep_apnea", "type2_diabetes", "healthy", "sepsis"]) assert.ok(files.includes(`patient-${c}.json`), c);
  for (const s of ["ecg", "ecg12", "ppg", "hrv", "bp", "cgm", "resp", "spo2", "accel", "steps", "eeg", "spirometry"]) assert.ok(files.includes(`signal-${s}.json`), s);
  for (const f of files) {
    const j = JSON.parse(fs.readFileSync(path.join(out, "fhir", f), "utf8"));
    assert.ok(j.resourceType, f);
    if (j.resourceType === "Bundle" && j.entry?.[0]?.resource?.meta) assert.ok(j.entry.every((e) => e.resource.meta.security.some((s) => s.code === "HTEST")), f);
  }
});

test("HL7 samples: every ADT event and signal, CR separators only, one MSH each, version 2.5.1, processing id T", () => {
  const files = list("hl7", ".hl7");
  assert.ok(files.length >= 40, String(files.length));
  for (const ev of ["A01", "A03", "A04", "A08"]) assert.ok(files.some((f) => f.startsWith(`adt-${ev}-`)), ev);
  for (const s of ["ecg", "ecg12", "cgm", "steps", "eeg", "spirometry"]) assert.ok(files.includes(`oru-${s}.hl7`), s);
  for (const f of files) {
    const t = fs.readFileSync(path.join(out, "hl7", f), "utf8");
    assert.ok(!t.includes("\n"), `${f} contains LF`);
    const segs = t.split("\r").filter(Boolean);
    assert.equal(segs.filter((s) => s.startsWith("MSH|")).length, 1, f);
    const msh = segs[0].split("|");
    assert.equal(msh[11], "2.5.1", f); assert.equal(msh[10], "T", f);
  }
});

test("negative controls and runner exist; the runner pins a checksum and refuses to continue on mismatch", () => {
  assert.ok(fs.readdirSync("validation/negative/fhir").length >= 2);
  assert.ok(fs.readdirSync("validation/negative/hl7").length >= 3);
  const run = fs.readFileSync("validation/run.sh", "utf8");
  assert.match(run, /FHIR_VALIDATOR_SHA256=[0-9a-f]{64}/); assert.match(run, /checksum mismatch/); assert.match(run, /must be rejected/);
  const wf = fs.readFileSync(".github/workflows/validate-standards.yml", "utf8");
  assert.match(wf, /validation\/run\.sh fhir/); assert.match(wf, /validation\/run\.sh hl7/);
});
