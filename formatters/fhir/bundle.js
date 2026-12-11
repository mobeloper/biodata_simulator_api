import { generatePatient } from "../../engine/patient.js";
import { runSignal, SIGNALS } from "../../engine/signals/registry.js";
import { patientResource, conditionResources, vitalObservations, signalObservations } from "./resources.js";

export const DEFAULT_ANCHOR = "2026-01-01T00:00:00Z";

export function parseSignals(v) {
  const list = Array.isArray(v) ? v : String(v ?? "").split(",");
  const names = list.map((s) => s.trim()).filter(Boolean);
  const bad = names.filter((n) => !SIGNALS[n]);
  if (bad.length) throw new RangeError(`unknown signal(s): ${bad.join(", ")}. Available: ${Object.keys(SIGNALS).join(", ")}`);
  return [...new Set(names)];
}

const entry = (base, res) => ({ fullUrl: `${base}/${res.resourceType}/${res.id}`, resource: res });

/** One synthetic patient as a FHIR R4 collection Bundle: Patient, Conditions, vitals/labs, optional signals. */
export function patientBundle(params = {}, { baseUrl = "http://localhost:8080/fhir" } = {}) {
  const seed = params.seed ?? Date.now();
  const anchorDate = params.date ?? DEFAULT_ANCHOR;
  if (Number.isNaN(Date.parse(anchorDate))) throw new RangeError("date must be an ISO 8601 date-time");
  const signals = parseSignals(params.signals);
  const num = (v) => (v !== undefined && v !== "" ? Number(v) : undefined);
  const patient = generatePatient({ seed, age: num(params.age), sex: params.sex, condition: params.condition, severity: params.severity });
  const ctx = { anchorDate: new Date(anchorDate).toISOString() };

  const resources = [patientResource(patient, ctx), ...conditionResources(patient, ctx), ...vitalObservations(patient, ctx)];
  for (const name of signals) {
    const { result } = runSignal(name, params, { seed, patient });
    resources.push(...signalObservations(name, result, patient, ctx));
  }
  return {
    resourceType: "Bundle", type: "collection", timestamp: ctx.anchorDate,
    meta: { tag: [{ system: "https://github.com/mobeloper/biodata_simulator_api/CodeSystem/tags", code: "synthetic" }] },
    entry: resources.map((r) => entry(baseUrl, r)),
  };
}

/** searchset Bundle of N patients (seeds seed, seed+1, ...). */
export function patientSearchset(params = {}, { baseUrl } = {}) {
  const count = Math.min(100, Math.max(1, Number(params._count ?? 10)));
  const seed0 = Number(params.seed ?? 1);
  const ctx = { anchorDate: new Date(params.date ?? DEFAULT_ANCHOR).toISOString() };
  const entries = [];
  for (let i = 0; i < count; i++) {
    const p = generatePatient({ seed: seed0 + i, age: params.age !== undefined ? Number(params.age) : undefined, sex: params.sex, condition: params.condition, severity: params.severity });
    entries.push({ ...entry(baseUrl ?? "http://localhost:8080/fhir", patientResource(p, ctx)), search: { mode: "match" } });
  }
  return { resourceType: "Bundle", type: "searchset", total: count, entry: entries };
}

export const toNdjson = (bundle) => bundle.entry.map((e) => JSON.stringify(e.resource)).join("\n") + "\n";

export const operationOutcome = (message, code = "invalid") => ({ resourceType: "OperationOutcome", issue: [{ severity: "error", code, diagnostics: message }] });
