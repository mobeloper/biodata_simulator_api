import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";

import { conditions, SEVERITY } from "../engine/conditions.js";
import { generatePatient } from "../engine/patient.js";
import { cohortPatients, cohortSummary, cohortId, MAX_COHORT } from "../engine/cohort.js";
import { SIGNALS, runSignal } from "../engine/signals/registry.js";
import { RHYTHMS } from "../engine/signals/beats.js";
import { ACTIVITIES } from "../engine/signals/activity.js";
import { STATES } from "../engine/signals/eeg.js";
import { CGM_PROFILES } from "../engine/signals/cgm.js";
import { LEADS } from "../engine/signals/ecg.js";
import { LEVELS } from "../engine/signals/steps.js";
import { patientBundle } from "../formatters/fhir/bundle.js";
import { buildAdt, buildOru, ADT_EVENTS } from "../formatters/hl7v2/messages.js";
import { patientsTable, signalsTable, EXPORT_SCHEMAS, EXPORT_SIGNALS } from "../formatters/export/tables.js";
import { writeTableFile } from "../formatters/export/files.js";
import { FORMATS } from "../formatters/export/writers.js";
import { STYLES } from "../formatters/export/llm.js";
import { buildSpec } from "../openapi/spec.js";
import { previewShape, jsonText } from "./shape.js";

const VERSION = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8")).version;
const CONDITION_CODES = Object.keys(conditions);
const SIGNAL_NAMES = Object.keys(SIGNALS);
const DEFAULT_OUTPUT_DIR = path.join(os.tmpdir(), "biodata-simulator-exports");

const INSTRUCTIONS = `Biodata Simulator: generates SYNTHETIC patients and biosignals (no real patient data, no PHI). Not for clinical decisions; not certified by HIPAA/HITRUST.
- Everything is deterministic: the same seed and parameters always give the same result. Pass a seed to make results reproducible; omit it for a fresh sample.
- Start with list_capabilities to see conditions, signals and options.
- generate_signal returns metadata, metrics, ground-truth labels and a SHORT PREVIEW of the waveform (use max_samples to see more). To get full waveforms or large cohorts, call export_dataset_file (CSV, NDJSON, JSONL or Parquet) and read the file.
- generate_fhir_bundle and generate_hl7_message produce standards-formatted test data (FHIR R4, HL7 v2.5.1). Every record is marked as test/synthetic.
- Patient age is 0-120. Condition drives vitals, ECG rhythm (afib), apnea (sleep_apnea) and CGM profile (diabetes).`;

// ---- input schema pieces -----------------------------------------------------------------------
const seed = z.union([z.number().int(), z.string().min(1).max(64)]).optional().describe("Seed for reproducible output (omit for a random sample)");
const patientFields = {
  seed,
  age: z.number().int().min(0).max(120).optional().describe("Age in years (random if omitted)"),
  sex: z.enum(["female", "male"]).optional().describe("Sex (random if omitted)"),
  condition: z.enum(CONDITION_CODES).optional().describe("Condition profile (default healthy)"),
  severity: z.enum(Object.keys(SEVERITY)).optional().describe("Severity: mild | moderate | severe (default moderate)"),
};
const cohortFields = {
  seed,
  n: z.number().int().min(1).max(MAX_COHORT).describe(`Number of patients (1-${MAX_COHORT})`),
  age_min: z.number().int().min(0).max(120).optional(), age_max: z.number().int().min(0).max(120).optional(),
  female_pct: z.number().min(0).max(100).optional().describe("Percent female (default 50)"),
  mix: z.record(z.string(), z.number().min(0).max(1)).optional().describe("Condition prevalence, e.g. {\"type2_diabetes\":0.2,\"hypertension\":0.3}; fractions sum <= 1, the rest are healthy"),
  severity: z.enum(Object.keys(SEVERITY)).optional(),
};
const signalFields = {
  height_cm: z.number().min(149).max(182).optional().describe("Spirometry: adult height in cm (age 18-85, default age 40)"),
  bronchodilator: z.enum(["pre", "post"]).optional().describe("Spirometry: simulated phase, default pre"),
  hr: z.number().min(30).max(250).optional().describe("Heart rate bpm (default from patient/rhythm)"),
  rhythm: z.enum(RHYTHMS).optional().describe("Cardiac rhythm for ecg/ecg12/ppg/hrv/bp (default from condition, else sinus)"),
  fs: z.number().positive().optional().describe("Sampling rate Hz (ranges differ per signal)"),
  duration_sec: z.number().positive().optional().describe("Duration in seconds (max differs per signal; e.g. ecg 60, ecg12 30, eeg 30, accel 600)"),
  noise: z.number().min(0).optional(),
  ectopic_rate: z.number().min(0).max(1).optional().describe("Fraction of ectopic beats for rhythm pvc|pac"),
  lead: z.enum(LEADS).optional().describe("ecg only: a single lead"),
  sbp: z.number().optional().describe("bp: mean systolic mmHg"), dbp: z.number().optional().describe("bp: mean diastolic mmHg"),
  rr: z.number().min(4).max(60).optional().describe("resp/spo2: breaths per minute"),
  apnea_index: z.number().min(0).max(120).optional().describe("resp/spo2: apnea events per hour"),
  baseline: z.number().min(70).max(100).optional().describe("spo2: baseline %"),
  dropout_rate: z.number().min(0).max(1).optional().describe("spo2/cgm: fraction of missing readings"),
  activity: z.enum(ACTIVITIES).optional().describe("accel: rest | walk | run | mixed"),
  state: z.enum(STATES).optional().describe("eeg: brain/sleep state"),
  days: z.number().positive().optional().describe("cgm (up to 14) / steps (1-30): days"),
  interval_min: z.number().min(1).max(15).optional().describe("cgm: minutes between readings"),
  activity_level: z.enum(Object.keys(LEVELS)).optional().describe("steps: sedentary | moderate | active"),
  cgm_condition: z.enum(Object.keys(CGM_PROFILES)).optional().describe("cgm: glucose profile override"),
};

// snake_case tool arguments -> the camelCase query-style params the engine expects
const SNAKE = { height_cm: "heightCm", duration_sec: "durationSec", ectopic_rate: "ectopicRate", apnea_index: "apneaIndex", dropout_rate: "dropoutRate", interval_min: "intervalMin", activity_level: "activityLevel", cgm_condition: "cgmCondition", age_min: "ageMin", age_max: "ageMax", female_pct: "femalePct" };
const toParams = (args) => Object.fromEntries(Object.entries(args).filter(([, v]) => v !== undefined).map(([k, v]) => [SNAKE[k] ?? k, v]));

const ok = (value) => ({ content: [{ type: "text", text: jsonText(value) }] });
const fail = (error) => ({ isError: true, content: [{ type: "text", text: `${error instanceof RangeError ? "Invalid input" : "Error"}: ${error.message}` }] });
const tool = (fn) => async (args) => { try { return ok(await fn(args ?? {})); } catch (e) { return fail(e); } };
const READ = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false };

export function createMcpServer({ allowFileExport = true, outputDir = process.env.MCP_OUTPUT_DIR || DEFAULT_OUTPUT_DIR } = {}) {
  const server = new McpServer({ name: "biodata-simulator", version: VERSION }, { instructions: INSTRUCTIONS });

  const capabilities = () => ({
    note: "All data is synthetic. Deterministic per seed.",
    conditions: Object.fromEntries(Object.entries(conditions).map(([code, c]) => [code, { label: c.label, icd10: c.icd10, snomed: c.snomed ?? null, traits: c.traits ?? {} }])),
    severities: Object.keys(SEVERITY),
    signals: Object.fromEntries(SIGNAL_NAMES.map((s) => [s, SIGNAL_HELP[s]])),
    rhythms: RHYTHMS, eegStates: STATES, activities: ACTIVITIES, cgmProfiles: Object.keys(CGM_PROFILES), ecgLeads: LEADS,
    exportFormats: Object.keys(FORMATS), exportStyles: STYLES, exportSignals: EXPORT_SIGNALS,
    standards: { fhir: "R4 (4.0.1)", hl7v2: `2.5.1 (${Object.keys(ADT_EVENTS).join(", ")} + ORU^R01)` },
  });

  server.registerTool("list_capabilities", {
    title: "List capabilities", description: "List supported conditions, signals, rhythms, EEG states, export formats and standards. Call this first.",
    inputSchema: {}, annotations: READ,
  }, tool(() => capabilities()));

  server.registerTool("generate_patient", {
    title: "Generate a synthetic patient", description: "One synthetic patient with age/sex/condition-dependent vitals and labs (heart rate, respiratory rate, blood pressure, SpO2, temperature, fasting glucose, HbA1c) with LOINC codes, plus condition traits (rhythm, apnea index).",
    inputSchema: patientFields, annotations: READ,
  }, tool((a) => generatePatient({ seed: a.seed ?? Date.now(), age: a.age, sex: a.sex, condition: a.condition, severity: a.severity })));

  server.registerTool("generate_signal", {
    title: "Generate a biosignal", description: `Generate one signal: ${SIGNAL_NAMES.join(", ")}. If age/sex/condition are given, rhythm, heart rate, apnea, SpO2 baseline and glucose profile follow the patient. Returns metadata, metrics, ground-truth labels and a preview of the data (first max_samples values plus min/max/mean of the full array); see _truncated.`,
    inputSchema: {
      signal: z.enum(SIGNAL_NAMES), ...patientFields, ...signalFields,
      max_samples: z.number().int().min(0).max(20000).default(100).describe("How many values of each long array to include (0 = statistics only). Use export_dataset_file for everything."),
    }, annotations: READ,
  }, tool((a) => {
    const { signal, max_samples, ...rest } = a;
    const q = toParams(rest);
    const { result, patient } = runSignal(signal, q, { seed: q.seed ?? Date.now() });
    const out = previewShape(result, max_samples ?? 100);
    return patient ? { patient: { id: patient.id, demographics: patient.demographics, conditions: patient.conditions, traits: patient.traits }, signal: out } : out;
  }));

  server.registerTool("generate_cohort", {
    title: "Generate a cohort", description: `A cohort of synthetic patients with a summary (sex split, age range, condition counts, mean vitals). Returns the first patient_limit patients; use export_dataset_file for all of them. Patient i has seed <seed>-<i>, so a larger n extends a smaller cohort.`,
    inputSchema: { ...cohortFields, patient_limit: z.number().int().min(0).max(200).default(10).describe("How many patients to include in the response") }, annotations: READ,
  }, tool((a) => {
    const q = toParams(a);
    const cp = { seed: q.seed ?? 1, n: q.n, ageMin: q.ageMin ?? 0, ageMax: q.ageMax ?? 95, femalePct: q.femalePct ?? 50, mix: q.mix ?? {}, severity: q.severity };
    const patients = [...cohortPatients(cp)];
    const limit = a.patient_limit ?? 10;
    return { id: cohortId(cp), synthetic: true, params: cp, summary: cohortSummary(patients), patients: patients.slice(0, limit), patientsShown: Math.min(limit, patients.length), patientsTotal: patients.length };
  }));

  server.registerTool("generate_fhir_bundle", {
    title: "Generate a FHIR R4 Bundle", description: "One synthetic patient as a FHIR R4 collection Bundle: Patient, Conditions (SNOMED + ICD-10-CM), vitals/labs (LOINC, UCUM). Optional signals are added as Observations with SampledData waveforms (keep duration_sec and fs small: the whole Bundle must fit in the response). All resources are tagged HTEST and synthetic.",
    inputSchema: { ...patientFields, signals: z.array(z.enum(SIGNAL_NAMES)).optional(), ...signalFields, date: z.string().optional().describe("Anchor ISO timestamp (default 2026-01-01T00:00:00Z)"),
      resource_index_only: z.boolean().default(false).describe("Return only a list of resources (type, id, code) instead of the full Bundle") }, annotations: READ,
  }, tool((a) => {
    const { resource_index_only, signals, ...rest } = a;
    const bundle = patientBundle({ ...toParams(rest), signals: (signals ?? []).join(",") }, { baseUrl: "urn:biodata-simulator" });
    if (!resource_index_only) return bundle;
    return { resourceType: "Bundle", type: bundle.type, total: bundle.entry.length, resources: bundle.entry.map((e) => ({ resourceType: e.resource.resourceType, id: e.resource.id, code: e.resource.code?.coding?.[0]?.display ?? e.resource.code?.text ?? null })) };
  }));

  server.registerTool("generate_hl7_message", {
    title: "Generate an HL7 v2.5.1 message", description: "An ADT (A01 admit, A03 discharge, A04 register, A08 update) or ORU^R01 (vitals/labs, plus optional signals as NA waveforms) message for the same synthetic patient. Returns the segments as an array (and the message id). MSH-11 is T (test); a ZSY segment marks the data synthetic.",
    inputSchema: { type: z.enum(["adt", "oru"]), event: z.enum(Object.keys(ADT_EVENTS)).optional().describe("ADT event (default A01)"), patient_class: z.enum(["I", "O", "E"]).optional(),
      ...patientFields, signals: z.array(z.enum(SIGNAL_NAMES)).optional(), ...signalFields, date: z.string().optional() }, annotations: READ,
  }, tool((a) => {
    const { type, signals, patient_class, ...rest } = a;
    const params = { ...toParams(rest), patientClass: patient_class, signals: (signals ?? []).join(",") };
    const m = (type === "adt" ? buildAdt : buildOru)(params);
    return { version: "2.5.1", type, patientId: m.patient.id, messageControlId: m.segments[0].split("|")[9], segments: m.segments };
  }));

  if (allowFileExport) {
    server.registerTool("export_dataset_file", {
      title: "Export a dataset to a file", description: `Write a large synthetic dataset to a file and return its path, row count and columns. dataset = "patients" (one row per patient) or a signal name (tidy rows per sample with ground-truth label columns, for every patient in the cohort). Formats: ${Object.keys(FORMATS).join(", ")} (style text|chat for patients with jsonl: LLM-ready records). Files are written only inside the server's output directory (${outputDir}).`,
      inputSchema: { dataset: z.enum(["patients", ...EXPORT_SIGNALS]), format: z.enum(Object.keys(FORMATS)).default("csv"), style: z.enum(STYLES).default("records"),
        ...cohortFields, ...signalFields, file_name: z.string().max(80).optional().describe("Optional base file name (sanitized; no directories)") },
      annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: true, openWorldHint: false },
    }, tool((a) => {
      const { dataset, format, style, file_name, ...rest } = a;
      const q = toParams(rest);
      if (style !== "records" && (format !== "jsonl" || dataset !== "patients")) throw new RangeError("style=text|chat requires format=jsonl and dataset=patients");
      const table = dataset === "patients" ? patientsTable(q) : signalsTable(dataset, q);
      const name = file_name || `${dataset}-${format}-seed${q.seed ?? 1}-n${q.n}${style !== "records" ? `-${style}` : ""}`;
      const info = writeTableFile(table, { format, dir: outputDir, name, n: q.n, style });
      return { ...info, format, dataset, style, synthetic: true, hint: "Read this file with your file tools, pandas, DuckDB, etc." };
    }));
  }

  // ---- resources ---------------------------------------------------------------------------------
  const json = (uri, value) => ({ contents: [{ uri, mimeType: "application/json", text: JSON.stringify(value, null, 1) }] });
  server.registerResource("capabilities", "biodata://capabilities", { title: "Capabilities", description: "Conditions, signals, rhythms, formats and standards.", mimeType: "application/json" }, (uri) => json(uri.href, capabilities()));
  server.registerResource("export-schemas", "biodata://schemas/export", { title: "Export table schemas", description: "Column names and types of every exportable table (patients and each signal).", mimeType: "application/json" }, (uri) => json(uri.href, EXPORT_SCHEMAS));
  server.registerResource("openapi", "biodata://openapi", { title: "OpenAPI 3.1 spec", description: "Full HTTP API description (for agents that call the REST API directly).", mimeType: "application/json" }, (uri) => json(uri.href, buildSpec({ version: VERSION })));

  // ---- prompt --------------------------------------------------------------------------------------
  server.registerPrompt("build_test_dataset", {
    title: "Build a synthetic test dataset", description: "Plan and generate a synthetic dataset for testing a model, app or integration.",
    argsSchema: { goal: z.string().describe("What you want to test, e.g. 'AFib detection from single-lead ECG'") },
  }, ({ goal }) => ({ messages: [{ role: "user", content: { type: "text", text: `I need synthetic data to test: ${goal}.\n1. Call list_capabilities.\n2. Choose conditions, ages and signals that cover the cases (include normal and abnormal examples).\n3. Preview with generate_patient / generate_signal.\n4. Write the full dataset with export_dataset_file (Parquet or CSV for signals; use ground-truth label columns for evaluation).\n5. Summarize what the dataset contains and its limits (simplified models, synthetic, not clinical).` } }] }));

  return server;
}

const SIGNAL_HELP = {
  ecg: "Single-lead ECG (mV) with rhythms sinus/bradycardia/tachycardia/afib/vtach/pvc/pac; labels: r_peaks, beat types",
  ecg12: "12-lead ECG (mV), same beats in every lead",
  ppg: "Photoplethysmogram; same beats as ECG; labels: systolic peaks",
  hrv: "RR intervals and HRV metrics (SDNN, RMSSD, pNN50) from the same beats",
  bp: "Arterial blood-pressure waveform (mmHg) and per-beat systolic/diastolic",
  cgm: "Continuous glucose monitor series (mg/dL): healthy, prediabetes, type1/type2 diabetes; time-in-range metrics; meal labels",
  resp: "Respiration waveform; labels: breath starts, apnea events",
  spo2: "SpO2 time series; desaturations follow the same apnea events as resp",
  accel: "Tri-axial accelerometer (g) for rest/walk/run/mixed; labels: step times",
  steps: "Daily step counts (minute resolution) by age and activity level",
  eeg: "Single-channel EEG (uV) by state (eyes open/closed, drowsy, N1-N3, REM, 3 Hz spike-wave); band-power metrics",
};
