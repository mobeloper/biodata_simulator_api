import { SYS, PROFILE, UCUM, SEVERITY_SNOMED, SIGNAL_DISPLAY } from "./codes.js";
import { createRng } from "../../engine/rng.js";

export const FHIR_VERSION = "4.0.1";
const iso = (ms) => new Date(ms).toISOString();

/** Every generated resource is marked as test data and as synthetic. */
export const syntheticMeta = (profile) => ({
  ...(profile ? { profile: [profile] } : {}),
  security: [{ system: SYS.actReason, code: "HTEST", display: "test health data" }],
  tag: [{ system: SYS.tags, code: "synthetic", display: "Synthetic data - not real patient information" }],
});

const ref = (patient) => ({ reference: `Patient/${patient.id}` });
const quantity = (value, u) => { const m = UCUM[u] ?? { unit: u, code: u }; return { value, unit: m.unit, system: SYS.ucum, code: m.code }; };

/** Deterministic synthetic birth date (YYYY-MM-DD) consistent with the patient age at the anchor date. */
export function birthDate(patient, anchorDate) {
  const rng = createRng(`${patient.seed}:dob`);
  const year = new Date(anchorDate).getUTCFullYear() - patient.demographics.age - 1;
  return `${year}-${String(rng.int(1, 12)).padStart(2, "0")}-${String(rng.int(1, 28)).padStart(2, "0")}`;
}

export function patientResource(patient, { anchorDate }) {
  return {
    resourceType: "Patient", id: patient.id, meta: syntheticMeta(),
    identifier: [{ system: SYS.patientId, value: patient.id }],
    active: true,
    name: [{ use: "anonymous", text: `Synthetic Patient ${patient.id.replace("synthetic-", "")}`, family: "Synthetic", given: [patient.id.replace("synthetic-", "")] }],
    gender: patient.demographics.sex, birthDate: birthDate(patient, anchorDate),
  };
}

export function conditionResources(patient, { anchorDate }) {
  return patient.conditions.map((c) => ({
    resourceType: "Condition", id: `${patient.id}-cond-${c.code.replace(/_/g, "-")}`, meta: syntheticMeta(),
    clinicalStatus: { coding: [{ system: SYS.condClinical, code: "active" }] },
    verificationStatus: { coding: [{ system: SYS.condVerification, code: "confirmed" }] },
    severity: { coding: [{ system: SYS.snomed, ...SEVERITY_SNOMED[c.severity] }] },
    code: { coding: [{ system: SYS.snomed, code: c.snomed, display: c.label }, { system: SYS.icd10cm, code: c.icd10, display: c.label }], text: c.label },
    subject: ref(patient), recordedDate: anchorDate,
  }));
}

const VITAL_PROFILE = { heartRate: PROFILE.heartRate, respiratoryRate: PROFILE.respiratoryRate, spo2: PROFILE.spo2, temperature: PROFILE.temperature };
const DISPLAY = { heartRate: "Heart rate", respiratoryRate: "Respiratory rate", spo2: "Oxygen saturation in Arterial blood by Pulse oximetry", temperature: "Body temperature", glucoseFasting: "Fasting glucose [Mass/volume] in Serum or Plasma", hba1c: "Hemoglobin A1c/Hemoglobin.total in Blood" };
const LAB = new Set(["glucoseFasting", "hba1c"]);

export function vitalObservations(patient, { anchorDate }) {
  const v = patient.vitals;
  const common = { resourceType: "Observation", status: "final", subject: ref(patient), effectiveDateTime: anchorDate };
  const cat = (code) => [{ coding: [{ system: SYS.obsCategory, code }] }];
  const out = [];
  for (const [name, o] of Object.entries(v)) {
    if (name === "systolic" || name === "diastolic") continue;
    out.push({
      ...common, id: `${patient.id}-${name}`, meta: syntheticMeta(VITAL_PROFILE[name]),
      category: cat(LAB.has(name) ? "laboratory" : "vital-signs"),
      code: { coding: [...(name === "spo2" ? [{ system: SYS.loinc, code: "2708-6", display: "Oxygen saturation in Arterial blood" }] : []), { system: SYS.loinc, code: o.loinc, display: DISPLAY[name] }] },
      valueQuantity: quantity(o.value, o.unit),
    });
  }
  out.push({
    ...common, id: `${patient.id}-bp`, meta: syntheticMeta(PROFILE.bp), category: cat("vital-signs"),
    code: { coding: [{ system: SYS.loinc, code: "85354-9", display: "Blood pressure panel with all children optional" }] },
    component: [
      { code: { coding: [{ system: SYS.loinc, code: v.systolic.loinc, display: "Systolic blood pressure" }] }, valueQuantity: quantity(v.systolic.value, "mmHg") },
      { code: { coding: [{ system: SYS.loinc, code: v.diastolic.loinc, display: "Diastolic blood pressure" }] }, valueQuantity: quantity(v.diastolic.value, "mmHg") },
    ],
  });
  return out;
}

// ---- signals -------------------------------------------------------------------------------

/** FHIR SampledData: origin, period (ms), dimensions, space-separated data; "E" marks missing readings. */
export function sampledData(samples, periodMs, unit) {
  return {
    origin: quantity(0, unit), period: Math.round(periodMs * 1e4) / 1e4, dimensions: 1,
    data: samples.map((v) => (v === null || v === undefined ? "E" : String(v))).join(" "),
  };
}

const sigCode = (name, display = SIGNAL_DISPLAY[name]) => ({ coding: [{ system: SYS.signals, code: name, display }], text: display });
const period = (startIso, seconds) => ({ start: startIso, end: iso(Date.parse(startIso) + seconds * 1000) });
const num = (v) => Math.round(v * 1e4) / 1e4;
const comp = (name, display, extra) => ({ code: sigCode(name, display), ...extra });
const metricComp = (name, value, unit) => comp(`metric-${name}`, name, { valueQuantity: quantity(num(value), unit) });

/** Convert a registry signal result into Observation(s). */
export function signalObservations(name, r, patient, { anchorDate }) {
  const base = { resourceType: "Observation", status: "final", subject: ref(patient), category: [{ coding: [{ system: SYS.obsCategory, code: "exam" }] }], meta: syntheticMeta() };
  const id = (s) => `${patient.id}-sig-${s}`; // own namespace: the vitals use `${patient.id}-bp`, `-spo2`, ...
  const t0 = anchorDate;

  if (name === "steps") {
    return r.dailyTotals.map((total, d) => ({
      resourceType: "Observation", id: id(`steps-day${d + 1}`), status: "final", subject: ref(patient), meta: syntheticMeta(),
      category: [{ coding: [{ system: SYS.obsCategory, code: "activity" }] }],
      code: { coding: [{ system: SYS.loinc, code: "55423-8", display: "Number of steps in unspecified time Pedometer" }] },
      effectivePeriod: period(iso(Date.parse(t0) + d * 86400000), 86400),
      valueQuantity: { value: total, unit: "steps", system: SYS.ucum, code: "{steps}" },
    }));
  }
  if (name === "cgm") {
    return [{ ...base, id: id("cgm"), code: sigCode("cgm"), effectivePeriod: period(r.startTime, r.values.length * r.intervalMin * 60),
      valueSampledData: sampledData(r.values, r.intervalMin * 60000, "mg/dL"),
      component: Object.entries(r.metrics).map(([k, v]) => metricComp(k, v, k.endsWith("Pct") ? "%" : k.endsWith("Mgdl") ? "mg/dL" : "%")) }];
  }
  if (name === "hrv") {
    return [{ ...base, id: id("hrv"), code: sigCode("hrv"), effectivePeriod: period(t0, r.durationSec),
      component: [
        comp("rr-intervals", "RR intervals", { valueSampledData: { origin: quantity(0, "ms"), period: 1, dimensions: 1, data: r.rrMs.join(" ") } }),
        metricComp("sdnn", r.metrics.sdnnMs, "ms"), metricComp("rmssd", r.metrics.rmssdMs, "ms"), metricComp("meanNn", r.metrics.meanNnMs, "ms"),
        metricComp("pnn50", r.metrics.pnn50, "%"),
      ] }];
  }
  const eff = period(t0, r.durationSec);
  const hz = (fs) => 1000 / fs;
  if (name === "spirometry") {
    const m = r.metrics;
    return [{ ...base, id: id(name), code: sigCode(name), effectivePeriod: eff, component: [
      comp("spirometry-volume", "Expired volume", { valueSampledData: sampledData(r.volumeL, hz(r.fs), "L") }),
      comp("spirometry-flow", "Expiratory flow", { valueSampledData: sampledData(r.flowLps, hz(r.fs), "L/s") }),
      metricComp("fev1L", m.fev1L, "L"), metricComp("fvcL", m.fvcL, "L"),
      metricComp("fev1Fvc", m.fev1Fvc, "1"), metricComp("pefLps", m.pefLps, "L/s"),
      metricComp("heightCm", r.heightCm, "cm"),
      comp("spirometry-pattern", "Simulated pattern", { valueString: r.labels.pattern }),
      comp("spirometry-bronchodilator", "Bronchodilator phase", { valueString: r.labels.bronchodilator }),
    ] }];
  }
  if (name === "ecg12") {
    return [{ ...base, id: id("ecg12"), code: sigCode("ecg12"), effectivePeriod: eff,
      component: r.leadOrder.map((lead) => comp(`lead-${lead}`, `Lead ${lead}`, { valueSampledData: sampledData(r.leads[lead], hz(r.fs), "mV") })) }];
  }
  if (name === "accel") {
    return [{ ...base, id: id("accel"), code: sigCode("accel"), effectivePeriod: eff,
      component: ["x", "y", "z"].map((ax) => comp(`axis-${ax}`, `Axis ${ax}`, { valueSampledData: sampledData(r.axes[ax], hz(r.fs), "g") })) }];
  }
  // single-channel waveforms: ecg, ppg, bp, resp, spo2, eeg
  return [{ ...base, id: id(name), code: sigCode(name), effectivePeriod: eff, valueSampledData: sampledData(r.samples, hz(r.fs), r.unit) }];
}
