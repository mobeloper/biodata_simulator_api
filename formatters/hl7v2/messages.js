import { reference } from "../../engine/reference.js";
import { hashSeed } from "../../engine/rng.js";
import { patientForSignals, runSignal, SIGNALS } from "../../engine/signals/registry.js";
import { parseSignals } from "../fhir/bundle.js";
import { birthDate } from "../fhir/resources.js";
import { UCUM } from "../fhir/codes.js";
import { esc, comp, cwe, ts, segment, msh, join, parse, field } from "./er7.js";

export const HL7_VERSION = "2.5.1";
export const ADT_EVENTS = { A01: "ADT_A01", A03: "ADT_A03", A04: "ADT_A01", A08: "ADT_A01" };
const APP = { sendingApp: "BIODATA_SIM", sendingFac: "SYNTHETIC", receivingApp: "TEST_APP", receivingFac: "TEST_FAC" };
const CODING = { icd10: "I10C", snomed: "SCT", loinc: "LN", ucum: "UCUM", local: "L" }; // HL7 table 0396 names
const DEFAULT_ANCHOR = "2026-01-01T00:00:00Z";
const SYNTHETIC_NOTE = "SYNTHETIC DATA - NOT A REAL PATIENT";

const controlId = (patient, kind) => `SYN${hashSeed(`${patient.id}:${kind}`).toString(16).toUpperCase().padStart(8, "0")}`;

function context(params, signals = []) {
  const seed = params.seed ?? Date.now();
  const anchor = params.date ?? DEFAULT_ANCHOR;
  if (Number.isNaN(Date.parse(anchor))) throw new RangeError("date must be an ISO 8601 date-time");
  const patient = params.patient ?? patientForSignals(params, seed, signals); // params.patient: reuse an existing patient (cohorts)
  return { seed, patient, anchor: new Date(anchor).toISOString(), zsy: params.zsy !== "false" && params.zsy !== false };
}

const header = (type, trigger, structure, ctl, anchor) => msh([
  APP.sendingApp, APP.sendingFac, APP.receivingApp, APP.receivingFac, ts(anchor), "", `${type}${trigger ? `^${trigger}` : ""}${structure ? `^${structure}` : ""}`,
  ctl, "T", HL7_VERSION, "", "", "AL", "NE", "", "UNICODE UTF-8",
]); // MSH-11 "T" = training/test, never production

const pid = (patient, anchor) => segment("PID", [
  "1", "", comp(esc(patient.id), "", "", "SYNTHETIC", "MR"), "",
  comp("Synthetic", esc(patient.id.replace("synthetic-", "")), "", "", "", "", "L"), "",
  birthDate(patient, anchor).replace(/-/g, ""), patient.demographics.sex === "female" ? "F" : "M",
]);

const pv1 = (cls, anchor) => { const f = Array(44).fill(""); f[0] = "1"; f[1] = cls; f[43] = ts(anchor); return segment("PV1", f); };
// PV1-44 = admit date/time

const zsy = () => segment("ZSY", ["1", esc(SYNTHETIC_NOTE)]);

/** ADT message: A01 admit, A03 discharge, A04 register, A08 update. Diagnoses become DG1 segments. */
export function buildAdt(params = {}) {
  const event = String(params.event ?? "A01").toUpperCase();
  if (!ADT_EVENTS[event]) throw new RangeError(`event must be one of ${Object.keys(ADT_EVENTS).join("|")}`);
  const cls = params.patientClass ?? (event === "A04" ? "O" : "I");
  if (!["I", "O", "E"].includes(cls)) throw new RangeError("patientClass must be I|O|E");
  const { patient, anchor, zsy: withZsy } = context(params);
  const segs = [
    header("ADT", event, ADT_EVENTS[event], controlId(patient, `adt-${event}`), anchor),
    segment("EVN", [event, ts(anchor)]),
    pid(patient, anchor),
    pv1(cls, anchor),
  ];
  if (event !== "A03") {
    patient.conditions.forEach((c, i) => segs.push(segment("DG1", [
      String(i + 1), "", comp(esc(c.icd10), esc(c.label), CODING.icd10), esc(c.label), ts(anchor), "F",
    ])));
  }
  if (withZsy) segs.push(zsy());
  return { patient, er7: join(segs), segments: segs };
}

// Reference ranges for OBX-7 / abnormal flags: age/sex +/-2 SD, clinical cut-offs where those are standard
const CLINICAL_RANGE = { spo2: [95, 100], glucoseFasting: [70, 99], hba1c: [4, 5.6] };
const LABEL = {
  heartRate: "Heart rate", respiratoryRate: "Respiratory rate", systolic: "Systolic blood pressure", diastolic: "Diastolic blood pressure",
  spo2: "Oxygen saturation by pulse oximetry", temperature: "Body temperature", glucoseFasting: "Fasting glucose", hba1c: "Hemoglobin A1c",
};
const round1 = (v) => Math.round(v * 10) / 10;

function obx(n, { type = "NM", id, value, unit, range, flag, time, sub }) {
  return segment("OBX", [String(n), type, id, sub ?? "", value, unit ?? "", range ?? "", flag ?? "", "", "", "F", "", "", time]);
}

function vitalObxs(patient, anchor, startAt) {
  const ref = reference(patient.demographics);
  const obs = [];
  let n = startAt;
  for (const [name, o] of Object.entries(patient.vitals)) {
    const [lo, hi] = CLINICAL_RANGE[name] ?? [ref[name].mean - 2 * ref[name].sd, ref[name].mean + 2 * ref[name].sd].map(round1);
    const u = UCUM[o.unit] ?? { unit: o.unit, code: o.unit };
    obs.push(obx(n++, {
      id: cwe(o.loinc, LABEL[name], CODING.loinc), value: o.value, unit: comp(esc(u.code), esc(u.unit), CODING.ucum),
      range: `${lo}-${hi}`, flag: o.value > hi ? "H" : o.value < lo ? "L" : "N", time: ts(anchor),
    }));
  }
  return { obs, next: n };
}

const NUMERIC_TYPES = new Set(["ecg", "ppg", "bp", "resp", "spo2", "eeg", "cgm"]);
const unitOf = (u) => { const m = UCUM[u] ?? { unit: u, code: u }; return comp(esc(m.code), esc(m.unit), CODING.ucum); };
const code = (name, text) => cwe(name, text, CODING.local);

/** Signal results as OBX. Waveforms use value type NA (numeric array, components separated by ^). */
function signalObxs(name, r, anchor, startAt) {
  const out = [];
  let n = startAt;
  const t = ts(anchor);
  const na = (arr) => arr.map((v) => (v === null ? "" : v)).join("^");
  const push = (o) => out.push(obx(n++, { time: t, ...o }));
  const note = (text) => out.push(segment("NTE", [String(out.filter((s) => s.startsWith("NTE")).length + 1), "", esc(text)]));
  if (NUMERIC_TYPES.has(name)) {
    const fs = r.fs ?? 1 / (r.intervalMin * 60);
    push({ type: "NA", id: code(name, name === "cgm" ? "Continuous glucose readings" : `${name.toUpperCase()} waveform`), value: na(r.samples ?? r.values), unit: unitOf(r.unit) });
    note(`Sampling rate ${Math.round(fs * 1e4) / 1e4} Hz; ${(r.samples ?? r.values).length} samples${name === "cgm" ? "; empty component = sensor dropout" : ""}`);
  } else if (name === "spirometry") {
    push({ type: "NA", id: code("spirometry-volume", "Expired volume"), value: na(r.volumeL), unit: unitOf("L") });
    push({ type: "NA", id: code("spirometry-flow", "Expiratory flow"), value: na(r.flowLps), unit: unitOf("L/s") });
    note(`Sampling rate ${r.fs} Hz, simulated ${r.labels.pattern}, ${r.labels.bronchodilator}-bronchodilator`);
    for (const [name, value, unit] of [["FEV1", r.metrics.fev1L, "L"], ["FVC", r.metrics.fvcL, "L"],
      ["FEV1/FVC", r.metrics.fev1Fvc, "1"], ["PEF", r.metrics.pefLps, "L/s"], ["Height", r.heightCm, "cm"]]) {
      push({ id: code(`spirometry-${name}`, name), value, unit: unitOf(unit) });
    }
  } else if (name === "ecg12") {
    for (const lead of r.leadOrder) push({ type: "NA", id: code("ecg12", "12-lead ECG waveform"), sub: lead, value: na(r.leads[lead]), unit: unitOf("mV") });
    note(`Sampling rate ${r.fs} Hz; sub-ID = lead`);
  } else if (name === "accel") {
    for (const ax of ["x", "y", "z"]) push({ type: "NA", id: code("accel", "Accelerometer waveform"), sub: ax, value: na(r.axes[ax]), unit: unitOf("g") });
    note(`Sampling rate ${r.fs} Hz; sub-ID = axis`);
  } else if (name === "hrv") {
    for (const [k, v, u] of [["sdnn", r.metrics.sdnnMs, "ms"], ["rmssd", r.metrics.rmssdMs, "ms"], ["meanNn", r.metrics.meanNnMs, "ms"], ["pnn50", r.metrics.pnn50, "%"]]) {
      push({ id: code(`hrv-${k}`, `HRV ${k}`), value: v, unit: unitOf(u) });
    }
  } else if (name === "steps") {
    r.dailyTotals.forEach((total, d) => push({ id: cwe("55423-8", "Number of steps in unspecified time Pedometer", CODING.loinc), sub: String(d + 1), value: total, unit: comp("{steps}", "steps", CODING.ucum) }));
  }
  return { obs: out, next: n };
}

/** ORU^R01 unsolicited observation result: one OBR for vitals/labs (+ one OBR per requested signal). */
export function buildOru(params = {}) {
  const signals = parseSignals(params.signals);
  const { patient, seed, anchor, zsy: withZsy } = context(params, signals);
  const cls = params.patientClass ?? "O";
  if (!["I", "O", "E"].includes(cls)) throw new RangeError("patientClass must be I|O|E");
  const segs = [header("ORU", "R01", "ORU_R01", controlId(patient, "oru"), anchor), pid(patient, anchor), pv1(cls, anchor)];
  let obrN = 1;
  const obr = (idCode, text, system) => segs.push(segment("OBR", [String(obrN++), "", esc(`${patient.id}-${obrN - 1}`), cwe(idCode, text, system), "", "", ts(anchor)]));

  obr("85353-1", "Vital signs, weight, height, head circumference, oximetry & BMI panel", CODING.loinc);
  const v = vitalObxs(patient, anchor, 1);
  segs.push(...v.obs);
  for (const name of signals) {
    const { result } = runSignal(name, params, { seed, patient });
    obr(name, `${name} (synthetic)`, CODING.local);
    segs.push(...signalObxs(name, result, anchor, 1).obs);
  }
  if (withZsy) segs.push(zsy());
  return { patient, er7: join(segs), segments: segs };
}

/** ACK for a received message (used by the MLLP listener). */
export function buildAck(incoming, { ok = true, text = "" } = {}) {
  let ctl = "", trigger = "";
  let sendApp = "", sendFac = "";
  try {
    const msh = parse(incoming)[0];
    ctl = field(msh, 10); sendApp = field(msh, 3); sendFac = field(msh, 4);
    trigger = field(msh, 9).split("^")[1] ?? "";
  } catch { ok = false; text = text || "Unparseable message"; }
  const now = new Date().toISOString();
  return join([
    msh([APP.sendingApp, APP.sendingFac, sendApp, sendFac, ts(now), "", `ACK${trigger ? `^${trigger}` : ""}^ACK`, `ACK${Date.now()}`, "T", HL7_VERSION]),
    segment("MSA", [ok ? "AA" : "AE", esc(ctl), esc(text)]),
  ]);
}

export { SIGNALS };

/** HL7 batch file (FHS/BHS ... BTS/FTS) wrapping already-built ER7 messages. */
export function buildBatch(messages, { anchor = DEFAULT_ANCHOR, name = "SYNTHETIC-BATCH" } = {}) {
  const t = ts(anchor);
  const head = [segment("FHS", [ENCODING, APP.sendingApp, APP.sendingFac, APP.receivingApp, APP.receivingFac, t, "", esc(name)]),
    segment("BHS", [ENCODING, APP.sendingApp, APP.sendingFac, APP.receivingApp, APP.receivingFac, t, "", esc(name)])];
  const tail = [segment("BTS", [String(messages.length)]), segment("FTS", ["1"])];
  return join(head) + messages.join("") + join(tail);
}
const ENCODING = "^~\\&";
