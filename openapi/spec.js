import { conditions, SEVERITY } from "../engine/conditions.js";
import { SIGNALS } from "../engine/signals/registry.js";
import { RHYTHMS } from "../engine/signals/beats.js";
import { ACTIVITIES } from "../engine/signals/activity.js";
import { STATES } from "../engine/signals/eeg.js";
import { CGM_PROFILES } from "../engine/signals/cgm.js";
import { LEADS } from "../engine/signals/ecg.js";
import { LEVELS } from "../engine/signals/steps.js";
import { ADT_EVENTS } from "../formatters/hl7v2/messages.js";
import { EXPORT_SIGNALS } from "../formatters/export/tables.js";
import { STYLES } from "../formatters/export/llm.js";
import { FORMATS } from "../formatters/export/writers.js";
import { MAX_COHORT } from "../engine/cohort.js";

// Enums come straight from the engine, so the spec cannot list a condition/rhythm/signal the code does not support.
const CONDITIONS = Object.keys(conditions);
const SIGNAL_NAMES = Object.keys(SIGNALS);
const p = (name, schema, description, extra = {}) => ({ name, in: "query", required: false, description, schema, ...extra });
const ref = (name) => ({ $ref: `#/components/parameters/${name}` });
const schemaRef = (name) => ({ $ref: `#/components/schemas/${name}` });
const json = (schema, description = "OK") => ({ description, content: { "application/json": { schema } } });
const text = (type, description) => ({ description, content: { [type]: { schema: { type: "string" } } } });
const err = (description = "Invalid parameters") => ({ description, content: { "application/json": { schema: schemaRef("Error") } } });
const SYNTH = { "X-Synthetic-Data": { description: "Always `true`.", schema: { type: "string" } } };

export function buildSpec(opts = {}) {
  const spec = buildBaseSpec(opts);
  // POST variants of the HL7 endpoints take the same parameters as a JSON body (derived from GET so they cannot diverge)
  for (const path of ["/hl7/adt", "/hl7/oru"]) {
    const get = spec.paths[path].get;
    spec.paths[path].post = { ...get, summary: `${get.summary} (parameters in a JSON body)`, parameters: undefined,
      requestBody: { required: false, content: { "application/json": { schema: { type: "object", additionalProperties: true, description: "Same parameters as the GET query string." } } } } };
  }
  return spec;
}

function buildBaseSpec({ version = "1.0.0", serverUrl = "/" } = {}) {
  const spirometryParams = [
    p("heightCm", { type: "number", minimum: 149, maximum: 182 }, "Spirometry: standing height in cm. Ages 18-85 only (default age 40)."),
    p("bronchodilator", { type: "string", enum: ["pre", "post"], default: "pre" }, "Spirometry: simulated bronchodilator phase."),
  ];
  const signalParams = [
    "seed", "age", "sex", "condition", "severity",
  ].map(ref).concat([
    ...spirometryParams,
    p("hr", { type: "number", minimum: 30, maximum: 250 }, "Heart rate (bpm). Default comes from the patient (if age/sex/condition given) or the rhythm."),
    p("rhythm", { type: "string", enum: RHYTHMS }, "Cardiac rhythm for ecg/ecg12/ppg/hrv/bp. Defaults to the patient's rhythm trait (e.g. condition=afib), else `sinus`."),
    p("fs", { type: "number" }, "Sampling rate (Hz). Ranges differ by signal (e.g. ecg 50-1000, ppg 25-500, eeg 64-512)."),
    p("durationSec", { type: "number", exclusiveMinimum: 0 }, "Duration in seconds (max differs by signal: ecg/ppg/bp 60, ecg12/eeg 30, accel 600, hrv 300)."),
    p("noise", { type: "number", minimum: 0 }, "Noise level (signal-specific units)."),
    p("ectopicRate", { type: "number", minimum: 0, maximum: 1 }, "For rhythm=pvc|pac: fraction of beats that are ectopic (default 0.12)."),
    p("lead", { type: "string", enum: LEADS }, "ecg only: single lead (omit for a generic lead)."),
    p("sbp", { type: "number" }, "bp: mean systolic mmHg (default from patient, else 120)."),
    p("dbp", { type: "number" }, "bp: mean diastolic mmHg (default from patient, else 80)."),
    p("rr", { type: "number", minimum: 4, maximum: 60 }, "resp/spo2: breaths per minute."),
    p("apneaIndex", { type: "number", minimum: 0, maximum: 120 }, "resp/spo2: apnea events per hour (default from condition=sleep_apnea)."),
    p("baseline", { type: "number", minimum: 70, maximum: 100 }, "spo2: baseline saturation %."),
    p("dropoutRate", { type: "number", minimum: 0, maximum: 1 }, "spo2/cgm: fraction of missing readings."),
    p("activity", { type: "string", enum: ACTIVITIES }, "accel: activity (default mixed)."),
    p("state", { type: "string", enum: STATES }, "eeg: brain/sleep state."),
    p("days", { type: "number" }, "cgm (0.04-14) and steps (1-30): number of days."),
    p("intervalMin", { type: "number", minimum: 1, maximum: 15 }, "cgm: sampling interval in minutes (default 5)."),
    p("activityLevel", { type: "string", enum: Object.keys(LEVELS) }, "steps: activity level."),
    p("cgmCondition", { type: "string", enum: Object.keys(CGM_PROFILES) }, "cgm: glucose profile override."),
  ]);
  const cohortParams = [
    p("n", { type: "integer", minimum: 1, maximum: MAX_COHORT, default: 100 }, "Number of patients."),
    p("ageMin", { type: "integer", minimum: 0, maximum: 120 }, "Minimum age (default 0, or 18 with spirometry)."),
    p("ageMax", { type: "integer", minimum: 0, maximum: 120 }, "Maximum age (default 95, or 85 with spirometry)."),
    p("femalePct", { type: "number", minimum: 0, maximum: 100, default: 50 }, "Percent female."),
    p("mix", { type: "string", example: "type2_diabetes:0.2,hypertension:0.3" }, "Condition prevalence `condition:fraction,...` (fractions sum <= 1; the rest are healthy). In a POST body this may also be an object."),
    p("severity", { type: "string", enum: Object.keys(SEVERITY) }, "Fix the severity for everyone (default: a mild/moderate/severe mix)."),
    ref("seed"),
  ];
  const cohortBody = {
    type: "object", additionalProperties: true,
    properties: {
      n: { type: "integer", minimum: 1, maximum: MAX_COHORT }, seed: { type: ["string", "integer"] }, ageMin: { type: "integer" }, ageMax: { type: "integer" }, femalePct: { type: "number" },
      mix: { oneOf: [{ type: "string" }, { type: "object", additionalProperties: { type: "number", minimum: 0, maximum: 1 } }], example: { type2_diabetes: 0.2, hypertension: 0.3 } },
      severity: { type: "string", enum: Object.keys(SEVERITY) },
      output: { type: "string", enum: ["json", "fhir", "fhir-ndjson", "hl7"], default: "json" },
      message: { type: "string", enum: ["adt", "oru"], default: "adt", description: "output=hl7 only" },
      ...Object.fromEntries(spirometryParams.map(({ name, schema }) => [name, schema])),
      signals: { type: "string", example: "ecg,cgm", description: "output=fhir|fhir-ndjson|hl7(oru) only" },
      date: { type: "string", format: "date-time" },
    },
  };
  const fhirParams = [...spirometryParams, ref("seed"), ref("age"), ref("sex"), ref("condition"), ref("severity"), ref("date"),
    p("signals", { type: "string", example: "ecg,cgm" }, `Comma-separated signals to include: ${SIGNAL_NAMES.join(", ")}.`)];

  const generateOp = (summary) => ({
    tags: ["FHIR"], summary,
    parameters: fhirParams,
    responses: {
      200: { description: "FHIR R4 collection Bundle (or NDJSON with `_format=ndjson` / `Accept: application/fhir+ndjson`).", content: { "application/fhir+json": { schema: schemaRef("FhirBundle") }, "application/fhir+ndjson": { schema: { type: "string" } } } },
      400: { description: "OperationOutcome", content: { "application/fhir+json": { schema: schemaRef("OperationOutcome") } } },
    },
  });
  const hl7Params = [ref("seed"), ref("age"), ref("sex"), ref("condition"), ref("severity"), ref("date"),
    p("patientClass", { type: "string", enum: ["I", "O", "E"] }, "PV1-2 patient class."),
    p("zsy", { type: "boolean", default: true }, "Include the ZSY synthetic-data segment."),
    p("_format", { type: "string", enum: ["er7", "json"], default: "er7" }, "`json` returns the segments as JSON.")];

  const patientsExport = {
    tags: ["Export"], summary: "Export a synthetic cohort as CSV, NDJSON, JSONL or Parquet",
    description: "CSV/NDJSON/JSONL stream; Parquet is built in memory. Limits: about 5M rows (2M for Parquet).",
    parameters: [...cohortParams, p("format", { type: "string", enum: Object.keys(FORMATS), default: "csv" }, "Output format."),
      p("style", { type: "string", enum: STYLES, default: "records" }, "`text` and `chat` require `format=jsonl` (patients only): natural-language narratives or chat-format supervised examples.")],
    responses: { 200: { description: "File download.", headers: SYNTH, content: Object.fromEntries(Object.values(FORMATS).map((f) => [f.type.split(";")[0], { schema: { type: "string", format: f.ext === "parquet" ? "binary" : undefined } }])) }, 400: err() },
  };

  return {
    openapi: "3.1.0",
    info: {
      title: "Biodata Simulator API", version,
      summary: "Self-hosted synthetic healthcare data: patients, biosignals, FHIR R4, HL7 v2, bulk export.",
      description: "Generates realistic, **reproducible** (seeded) synthetic patients and biosignals. All data is synthetic: no real patient information (PHI). Not for clinical decisions. Not certified by HIPAA/HITRUST or any other body.",
      license: { name: "AGPL-3.0-or-later", identifier: "AGPL-3.0-or-later" },
      contact: { url: "https://github.com/mobeloper/biodata_simulator_api" },
    },
    servers: [{ url: serverUrl, description: "This server" }],
    tags: [
      { name: "Patients" }, { name: "Signals", description: "Time-series biosignals. ECG, PPG, HRV and BP share beat times; respiration and SpO2 share apnea events." },
      { name: "Cohorts" }, { name: "Export" }, { name: "FHIR" }, { name: "HL7 v2" }, { name: "System" }, { name: "Legacy" },
    ],
    paths: {
      "/healthz": { get: { tags: ["System"], summary: "Health check", responses: { 200: json({ type: "object", properties: { status: { const: "ok" } } }) } } },
      "/v1/patients": { get: { tags: ["Patients"], summary: "Generate one synthetic patient", description: "Vitals and labs depend on age, sex and condition. Same `seed` and parameters give the same patient.",
        parameters: [ref("seed"), ref("age"), ref("sex"), ref("condition"), ref("severity")], responses: { 200: json(schemaRef("Patient")), 400: err() } } },
      "/v1/signals/{signal}": { get: { tags: ["Signals"], summary: "Generate a biosignal", description: "Parameters not given explicitly are derived from the patient when `age`/`sex`/`condition` are provided. Only the parameters relevant to the chosen signal are used.",
        parameters: [{ name: "signal", in: "path", required: true, schema: { type: "string", enum: SIGNAL_NAMES } }, ...signalParams],
        responses: { 200: json(schemaRef("SignalResult"), "Signal result. Waveforms have `samples` (or `leads`/`axes`) and ground-truth `labels`."), 400: err() } } },
      "/v1/cohorts": {
        post: { tags: ["Cohorts"], summary: "Generate a cohort of synthetic patients", description: `Deterministic cohort (patient i has seed \`<seed>-<i>\`). \`output\`: \`json\` (patients + summary statistics, n <= 1000), \`fhir\` (Bundle, n <= 500; <= 25 with signals), \`fhir-ndjson\` (n <= 5000; <= 100 with signals), \`hl7\` (FHS/BHS batch of ADT or ORU messages, n <= 2000; <= 25 with signals). For larger cohorts use /v1/export. Max n overall: ${MAX_COHORT}.`,
          requestBody: { required: true, content: { "application/json": { schema: cohortBody } } },
          responses: { 200: { description: "Cohort in the requested output.", headers: SYNTH, content: { "application/json": { schema: schemaRef("Cohort") }, "application/fhir+json": { schema: schemaRef("FhirBundle") }, "application/fhir+ndjson": { schema: { type: "string" } }, "x-application/hl7-v2+er7": { schema: { type: "string" } } } }, 400: err() } },
        get: { tags: ["Cohorts"], summary: "Same as POST, with query parameters", parameters: [...cohortParams, p("output", { type: "string", enum: ["json", "fhir", "fhir-ndjson", "hl7"], default: "json" }, "Output."), p("message", { type: "string", enum: ["adt", "oru"] }, "output=hl7 message type."), p("signals", { type: "string" }, "Signals to include."), ...spirometryParams, ref("date")],
          responses: { 200: { description: "Cohort.", headers: SYNTH, content: { "application/json": { schema: schemaRef("Cohort") } } }, 400: err() } },
      },
      "/v1/export": { get: { tags: ["Export"], summary: "Formats, styles, parameters and column schemas", description: "Machine-readable description of every export table; useful for agents and tools.", responses: { 200: json({ type: "object", additionalProperties: true }) } } },
      "/v1/export/patients": { get: patientsExport, post: { ...patientsExport, summary: "Same as GET, parameters in a JSON body", parameters: undefined, requestBody: { content: { "application/json": { schema: { type: "object", additionalProperties: true, properties: { ...cohortBody.properties, format: { type: "string", enum: Object.keys(FORMATS) }, style: { type: "string", enum: STYLES } } } } } } } },
      "/v1/export/signals/{name}": { get: { tags: ["Export"], summary: "Export one signal for every patient in a cohort (tidy long format with label columns)",
        parameters: [{ name: "name", in: "path", required: true, schema: { type: "string", enum: EXPORT_SIGNALS } }, ...cohortParams, p("format", { type: "string", enum: Object.keys(FORMATS), default: "csv" }, "Output format."), ...signalParams.filter((x) => !["$ref"].includes(Object.keys(x)[0]) && x.name !== undefined)],
        responses: { 200: { description: "File download.", headers: SYNTH, content: Object.fromEntries(Object.values(FORMATS).map((f) => [f.type.split(";")[0], { schema: { type: "string" } }])) }, 400: err("Invalid parameters, or the export would exceed the row limit.") } },
        post: { tags: ["Export"], summary: "Same as GET, parameters in a JSON body", parameters: [{ name: "name", in: "path", required: true, schema: { type: "string", enum: EXPORT_SIGNALS } }], requestBody: { content: { "application/json": { schema: { type: "object", additionalProperties: true } } } }, responses: { 200: { description: "File download.", headers: SYNTH, content: { "text/csv": { schema: { type: "string" } } } }, 400: err() } } },
      "/fhir/metadata": { get: { tags: ["FHIR"], summary: "CapabilityStatement", responses: { 200: { description: "CapabilityStatement (R4).", content: { "application/fhir+json": { schema: { type: "object" } } } } } } },
      "/fhir/OperationDefinition/generate": { get: { tags: ["FHIR"], summary: "OperationDefinition for $generate", responses: { 200: { description: "OperationDefinition.", content: { "application/fhir+json": { schema: { type: "object" } } } } } } },
      "/fhir/$generate": { get: generateOp("Generate one synthetic patient as a FHIR R4 Bundle"), post: { ...generateOp("Same as GET, parameters in a JSON body"), parameters: undefined, requestBody: { content: { "application/json": { schema: { type: "object", additionalProperties: true } } } } } },
      "/fhir/Patient": { get: { tags: ["FHIR"], summary: "Search: searchset Bundle of N synthetic patients", parameters: [p("_count", { type: "integer", minimum: 1, maximum: 100, default: 10 }, "Number of patients."), ref("seed"), ref("age"), ref("sex"), ref("condition"), ref("severity")],
        responses: { 200: { description: "searchset Bundle.", content: { "application/fhir+json": { schema: schemaRef("FhirBundle") } } }, 400: { description: "OperationOutcome", content: { "application/fhir+json": { schema: schemaRef("OperationOutcome") } } } } } },
      "/hl7/adt": { get: { tags: ["HL7 v2"], summary: "ADT message (HL7 v2.5.1)", parameters: [...hl7Params, p("event", { type: "string", enum: Object.keys(ADT_EVENTS), default: "A01" }, "Trigger event.")],
        responses: { 200: { description: "ER7 message (`\\r` segment separators) or JSON segments.", content: { "x-application/hl7-v2+er7": { schema: { type: "string" } }, "application/json": { schema: { type: "object" } } } }, 400: { description: "Invalid parameters", content: { "text/plain": { schema: { type: "string" } } } } } } },
      "/hl7/oru": { get: { tags: ["HL7 v2"], summary: "ORU^R01 observation result message (vitals, labs and optional signals as NA waveforms)", parameters: [...hl7Params, ...spirometryParams, p("signals", { type: "string", example: "ecg,cgm" }, "Signals to include.")],
        responses: { 200: { description: "ER7 message or JSON segments.", content: { "x-application/hl7-v2+er7": { schema: { type: "string" } }, "application/json": { schema: { type: "object" } } } }, 400: { description: "Invalid parameters", content: { "text/plain": { schema: { type: "string" } } } } } } },
      "/health/mock/v1": { get: { tags: ["Legacy"], summary: "Legacy static mock payload (random vitals + fixtures)", deprecated: true, responses: { 200: json({ type: "object", additionalProperties: true }) } } },
      "/health/activity/v1": { get: { tags: ["Legacy"], summary: "Metriport activity proxy (requires METRIPORT_API_KEY)", deprecated: true, parameters: [p("uid", { type: "string" }, "Metriport user id")], responses: { 200: json({ type: "object" }), 503: err("Proxy disabled: METRIPORT_API_KEY not set.") } } },
      "/health/sleep/v1": { get: { tags: ["Legacy"], summary: "Metriport sleep proxy (requires METRIPORT_API_KEY)", deprecated: true, parameters: [p("uid", { type: "string" }, "Metriport user id")], responses: { 200: json({ type: "object" }), 503: err("Proxy disabled: METRIPORT_API_KEY not set.") } } },
    },
    components: {
      parameters: {
        seed: p("seed", { oneOf: [{ type: "integer" }, { type: "string" }] }, "Seed for reproducible output. Same seed and parameters give identical results. Defaults to the current time."),
        age: p("age", { type: "integer", minimum: 0, maximum: 120 }, "Age in years (random if omitted)."),
        sex: p("sex", { type: "string", enum: ["female", "male"] }, "Sex (random if omitted)."),
        condition: p("condition", { type: "string", enum: CONDITIONS, default: "healthy" }, "Condition profile."),
        severity: p("severity", { type: "string", enum: Object.keys(SEVERITY), default: "moderate" }, "Severity (scales the condition's effect)."),
        date: p("date", { type: "string", format: "date-time", default: "2026-01-01T00:00:00Z" }, "Anchor timestamp used for effective times and the birth date (default fixed, so output is deterministic)."),
      },
      schemas: {
        Error: { type: "object", required: ["message"], properties: { message: { type: "string" } } },
        Vital: { type: "object", properties: { value: { type: "number" }, unit: { type: "string" }, loinc: { type: "string" } } },
        Patient: {
          type: "object", required: ["id", "synthetic", "demographics", "conditions", "vitals", "traits"],
          properties: {
            id: { type: "string", example: "synthetic-632733531" }, synthetic: { const: true }, seed: { type: ["string", "integer"] },
            demographics: { type: "object", properties: { age: { type: "integer" }, sex: { type: "string", enum: ["female", "male"] } } },
            conditions: { type: "array", items: { type: "object", properties: { code: { type: "string", enum: CONDITIONS }, label: { type: "string" }, icd10: { type: ["string", "null"] }, snomed: { type: ["string", "null"] }, severity: { type: "string", enum: Object.keys(SEVERITY) } } } },
            vitals: { type: "object", description: "heartRate, respiratoryRate, systolic, diastolic, spo2, temperature, glucoseFasting, hba1c", additionalProperties: schemaRef("Vital") },
            traits: { type: "object", description: "Condition traits that drive signals.", properties: { rhythm: { type: "string", enum: RHYTHMS }, apneaIndex: { type: "number" } } },
          },
        },
        SignalResult: { type: "object", required: ["synthetic", "seed"], additionalProperties: true,
          properties: { synthetic: { const: true }, seed: { type: ["string", "integer"] }, fs: { type: "number" }, durationSec: { type: "number" }, unit: { type: "string" },
            volumeL: { type: "array", items: { type: "number" }, description: "Spirometry: expired volume in L at i / fs, including t=0 and 8 s." },
            flowLps: { type: "array", items: { type: "number" }, description: "Spirometry: expiratory flow in L/s at the same indices as volumeL." },
            samples: { type: "array", items: { type: ["number", "null"] }, description: "Single-channel waveforms (ecg, ppg, bp, resp, spo2, eeg)." },
            leads: { type: "object", description: "ecg12: lead name -> samples." }, axes: { type: "object", description: "accel: x, y, z." }, values: { type: "array", items: { type: ["number", "null"] }, description: "cgm readings (null = dropout)." },
            labels: { type: "object", description: "Ground-truth labels (r peaks, beat types, apnea events, steps, meals, EEG events ...)." }, metrics: { type: "object", description: "Summary metrics (HRV, CGM time-in-range, SpO2, BP, EEG band power, spirometry fev1L/fvcL/fev1Fvc/pefLps ...)." } } },
        Cohort: { type: "object", properties: { id: { type: "string", example: "cohort-6d443a49" }, synthetic: { const: true }, params: { type: "object" }, summary: { type: "object", description: "n, sex counts, age mean/min/max, condition and severity counts, mean vitals." }, patients: { type: "array", items: schemaRef("Patient") } } },
        FhirBundle: { type: "object", required: ["resourceType", "type"], properties: { resourceType: { const: "Bundle" }, type: { type: "string", enum: ["collection", "searchset"] }, entry: { type: "array", items: { type: "object", properties: { fullUrl: { type: "string" }, resource: { type: "object", required: ["resourceType"] } } } } } },
        OperationOutcome: { type: "object", required: ["resourceType", "issue"], properties: { resourceType: { const: "OperationOutcome" }, issue: { type: "array", items: { type: "object", properties: { severity: { type: "string" }, code: { type: "string" }, diagnostics: { type: "string" } } } } } },
      },
    },
  };
}
