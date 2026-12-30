/**
 * The ONLY module that imports the repository's engine and formatters (../engine, ../formatters).
 * Everything else in the UI goes through this typed facade, so the boundary is one file and
 * the generated data is byte-identical to what the REST API and MCP server return for the same seed.
 */
import * as registry from "@engine/signals/registry.js";
import * as patientMod from "@engine/patient.js";
import * as cohortMod from "@engine/cohort.js";
import * as conditionsMod from "@engine/conditions.js";
import * as referenceMod from "@engine/reference.js";
import * as fhirBundle from "@formatters/fhir/bundle.js";
import * as hl7Messages from "@formatters/hl7v2/messages.js";

export type Params = Record<string, string | number | undefined>;
export type Sex = "female" | "male";

export interface Vital { value: number; unit: string; loinc: string }
export interface ConditionInfo { code: string; label: string; icd10: string | null; snomed: string | null; severity: string }
export interface Patient {
  id: string;
  synthetic: true;
  seed: string | number;
  demographics: { age: number; sex: Sex };
  conditions: ConditionInfo[];
  vitals: Record<string, Vital>;
  traits: { rhythm?: string; apneaIndex?: number };
}

export type Metrics = Record<string, number | string | Record<string, number>>;
export interface SignalResult {
  synthetic: true;
  seed: string | number;
  unit?: string;
  fs?: number;
  durationSec?: number;
  samples?: (number | null)[];
  volumeL?: number[];
  flowLps?: number[];
  values?: (number | null)[];
  timestamps?: string[];
  intervalMin?: number;
  leads?: Record<string, number[]>;
  leadOrder?: string[];
  axes?: Record<string, number[]>;
  dailyTotals?: number[];
  rrMs?: number[];
  beatTimesSec?: number[];
  labels?: Record<string, unknown>;
  metrics?: Metrics;
  [key: string]: unknown;
}
export interface SignalRun { seed: string | number; patient?: Patient; result: SignalResult }

export interface CohortSummary {
  n: number;
  sex: Record<string, number>;
  age: { mean: number | null; min: number; max: number };
  conditions: Record<string, number>;
  severity: Record<string, number>;
  vitalsMean: Record<string, { mean: number | null; unit: string }>;
}

const runSignalFn = registry.runSignal as unknown as (name: string, q?: Params, o?: { seed?: string | number; patient?: Patient }) => SignalRun;
const generatePatientFn = patientMod.generatePatient as unknown as (p?: Record<string, unknown>) => Patient;
const cohortPatientsFn = cohortMod.cohortPatients as unknown as (p: Record<string, unknown>) => Generator<Patient>;
const cohortSummaryFn = cohortMod.cohortSummary as unknown as (p: Patient[]) => CohortSummary;
const referenceFn = referenceMod.reference as unknown as (d: { age: number; sex: Sex }) => Record<string, { mean: number; sd: number; unit: string; loinc: string }>;
const patientBundleFn = fhirBundle.patientBundle as unknown as (p: Params, o?: { baseUrl?: string }) => { entry: { resource: Record<string, unknown> }[] } & Record<string, unknown>;
const buildOruFn = hl7Messages.buildOru as unknown as (p: Params) => { er7: string; segments: string[] };

/** Signal ids exactly as the engine registry exposes them. New engine signals appear here automatically. */
export const SIGNAL_IDS: string[] = Object.keys(registry.SIGNALS as Record<string, unknown>);

export const CONDITIONS = conditionsMod.conditions as unknown as Record<string, { label: string; icd10: string | null; snomed?: string }>;
export const SEVERITIES = Object.keys(conditionsMod.SEVERITY as Record<string, number>);

/** Defaults make every view deterministic and shareable: same URL, same data. */
export const PATIENT_DEFAULTS = { seed: 1, age: 40, sex: "female", condition: "healthy", severity: "moderate" } as const;

export function generate(signal: string, params: Params): SignalRun {
  return runSignalFn(signal, { ...PATIENT_DEFAULTS, ...params });
}

export function getPatient(params: Params = {}): Patient {
  const p = { ...PATIENT_DEFAULTS, ...params };
  return generatePatientFn({ seed: p.seed, age: Number(p.age), sex: p.sex, condition: p.condition, severity: p.severity });
}

export function getCohort(opts: { seed?: number; n: number; mix?: Record<string, number>; ageMin?: number; ageMax?: number; femalePct?: number }): { patients: Patient[]; summary: CohortSummary } {
  const patients = [...cohortPatientsFn({ seed: 1, ageMin: 0, ageMax: 95, femalePct: 50, mix: {}, ...opts })];
  return { patients, summary: cohortSummaryFn(patients) };
}

/** Normal range for a vital (mean +/- 2 SD, as used in the HL7 reference ranges) for flagging high/low values. */
export function normalRange(name: string, demographics: { age: number; sex: Sex }): { low: number; high: number } | null {
  const r = referenceFn(demographics)[name];
  if (!r) return null;
  const clinical: Record<string, [number, number]> = { spo2: [95, 100], glucoseFasting: [70, 99], hba1c: [4, 5.6] };
  const [low, high] = clinical[name] ?? [r.mean - 2 * r.sd, r.mean + 2 * r.sd];
  return { low, high };
}

/** FHIR R4 collection Bundle for one patient with this signal (same builder as /fhir/$generate). */
export function toFhir(signal: string, params: Params) {
  return patientBundleFn({ ...PATIENT_DEFAULTS, ...params, signals: signal }, { baseUrl: "http://localhost:8080/fhir" });
}

/** HL7 v2.5.1 ORU^R01 segments (same builder as /hl7/oru). */
export function toHl7(signal: string, params: Params): string[] {
  return buildOruFn({ ...PATIENT_DEFAULTS, ...params, signals: signal }).segments;
}
