import { cohortPatients, parseMix } from "../../engine/cohort.js";
import { runSignal, SIGNALS } from "../../engine/signals/registry.js";

// A "table" is { columns: [{name, type}], chunks: iterator of row-object arrays (one chunk per patient) }.
// type: string | int | double | bool. null/undefined = missing value.
const num = (v) => (v !== undefined && v !== "" ? Number(v) : undefined);
export function cohortParams(q, signals = []) {
  const spirometry = signals.includes("spirometry");
  const ageMin = num(q.ageMin) ?? (spirometry ? 18 : 0), ageMax = num(q.ageMax) ?? (spirometry ? 85 : 95);
  if (spirometry && (ageMin < 18 || ageMax > 85)) throw new RangeError("spirometry requires cohort ages 18-85");
  return {
    seed: q.seed ?? 1, n: num(q.n) ?? 100, ageMin, ageMax,
    femalePct: num(q.femalePct) ?? 50, mix: parseMix(q.mix), severity: q.severity || undefined,
  };
}

const C = (name, type) => ({ name, type });
export const PATIENT_COLUMNS = [
  C("patient_id", "string"), C("age", "int"), C("sex", "string"), C("condition", "string"), C("condition_icd10", "string"),
  C("severity", "string"), C("rhythm", "string"), C("apnea_index", "double"),
  C("heart_rate_bpm", "double"), C("respiratory_rate_per_min", "double"), C("systolic_mmhg", "double"), C("diastolic_mmhg", "double"),
  C("spo2_pct", "double"), C("temperature_c", "double"), C("fasting_glucose_mgdl", "double"), C("hba1c_pct", "double"),
];

export function patientRow(p) {
  const c = p.conditions[0];
  const v = (k) => p.vitals[k].value;
  return {
    patient_id: p.id, age: p.demographics.age, sex: p.demographics.sex, condition: c?.code ?? "healthy", condition_icd10: c?.icd10 ?? null,
    severity: c?.severity ?? null, rhythm: p.traits.rhythm ?? null, apnea_index: p.traits.apneaIndex ?? null,
    heart_rate_bpm: v("heartRate"), respiratory_rate_per_min: v("respiratoryRate"), systolic_mmhg: v("systolic"), diastolic_mmhg: v("diastolic"),
    spo2_pct: v("spo2"), temperature_c: v("temperature"), fasting_glucose_mgdl: v("glucoseFasting"), hba1c_pct: v("hba1c"),
  };
}

export function patientsTable(q) {
  const params = cohortParams(q);
  return { name: "patients", kind: "patients", columns: PATIENT_COLUMNS, chunks: (function* () { for (const p of cohortPatients(params)) yield [patientRow(p)]; })() };
}

// ---- signals: tidy long-format rows with ground-truth label columns --------------------------

const base = [C("patient_id", "string"), C("sample_index", "int"), C("time_s", "double")];
const set = (arr) => new Set(arr);
const r4 = (x) => Math.round(x * 1e4) / 1e4;

const SPEC = {
  ecg: { columns: [...base, C("mv", "double"), C("r_peak", "bool"), C("beat_type", "string")],
    rows: (id, r) => { const pk = new Map(r.labels.rPeaks.map((p, i) => [p, r.labels.beatTypes[i]]));
      return r.samples.map((v, i) => ({ patient_id: id, sample_index: i, time_s: r4(i / r.fs), mv: v, r_peak: pk.has(i), beat_type: pk.get(i) ?? null })); } },
  ecg12: { columns: [...base, C("lead", "string"), C("mv", "double"), C("r_peak", "bool")],
    rows: (id, r) => { const pk = set(r.labels.rPeaks); const out = [];
      for (const lead of r.leadOrder) r.leads[lead].forEach((v, i) => out.push({ patient_id: id, sample_index: i, time_s: r4(i / r.fs), lead, mv: v, r_peak: pk.has(i) }));
      return out; } },
  ppg: { columns: [...base, C("value", "double"), C("systolic_peak", "bool")],
    rows: (id, r) => { const pk = set(r.labels.systolicPeaks); return r.samples.map((v, i) => ({ patient_id: id, sample_index: i, time_s: r4(i / r.fs), value: v, systolic_peak: pk.has(i) })); } },
  bp: { columns: [...base, C("mmhg", "double"), C("systolic_peak", "bool")],
    rows: (id, r) => { const pk = set(r.labels.systolicPeaks); return r.samples.map((v, i) => ({ patient_id: id, sample_index: i, time_s: r4(i / r.fs), mmhg: v, systolic_peak: pk.has(i) })); } },
  resp: { columns: [...base, C("value", "double"), C("breath_start", "bool"), C("apnea", "bool")],
    rows: (id, r) => { const starts = set(r.labels.breathStarts.map((t) => Math.round(t * r.fs)));
      return r.samples.map((v, i) => { const t = i / r.fs; return { patient_id: id, sample_index: i, time_s: r4(t), value: v, breath_start: starts.has(i), apnea: r.labels.apneaEvents.some((a) => t >= a.start && t < a.end) }; }); } },
  spo2: { columns: [...base, C("spo2_pct", "double"), C("apnea", "bool")],
    rows: (id, r) => r.samples.map((v, i) => { const t = i / r.fs; return { patient_id: id, sample_index: i, time_s: r4(t), spo2_pct: v, apnea: r.labels.apneaEvents.some((a) => t >= a.start && t < a.end) }; }) },
  cgm: { columns: [C("patient_id", "string"), C("sample_index", "int"), C("timestamp", "string"), C("glucose_mgdl", "double"), C("meal_carbs_g", "double")],
    rows: (id, r) => r.values.map((v, i) => { const lo = i * r.intervalMin, hi = lo + r.intervalMin; const meal = r.labels.meals.filter((m) => m.tMin >= lo && m.tMin < hi).reduce((a, m) => a + m.carbsG, 0);
      return { patient_id: id, sample_index: i, timestamp: r.timestamps[i], glucose_mgdl: v, meal_carbs_g: meal || null }; }) },
  accel: { columns: [...base, C("x_g", "double"), C("y_g", "double"), C("z_g", "double"), C("step", "bool")],
    rows: (id, r) => { const st = set(r.labels.stepTimes.map((t) => Math.round(t * r.fs)));
      return r.axes.x.map((x, i) => ({ patient_id: id, sample_index: i, time_s: r4(i / r.fs), x_g: x, y_g: r.axes.y[i], z_g: r.axes.z[i], step: st.has(i) })); } },
  spirometry: { columns: [...base, C("volume_l", "double"), C("flow_lps", "double"), C("height_cm", "double"), C("pattern", "string"), C("bronchodilator", "string"),
    C("fev1_l", "double"), C("fvc_l", "double"), C("fev1_fvc", "double"), C("pef_lps", "double")],
    rows: (id, r) => r.volumeL.map((volume, i) => ({
      patient_id: id, sample_index: i, time_s: i / r.fs, volume_l: volume, flow_lps: r.flowLps[i], height_cm: r.heightCm,
      pattern: r.labels.pattern, bronchodilator: r.labels.bronchodilator, fev1_l: r.metrics.fev1L, fvc_l: r.metrics.fvcL,
      fev1_fvc: r.metrics.fev1Fvc, pef_lps: r.metrics.pefLps,
    })) },
  eeg: { columns: [...base, C("uv", "double"), C("event", "string")],
    rows: (id, r) => r.samples.map((v, i) => { const t = i / r.fs; const e = r.labels.events.find((ev) => t >= ev.start && t < ev.end); return { patient_id: id, sample_index: i, time_s: r4(t), uv: v, event: e?.type ?? null }; }) },
  hrv: { columns: [C("patient_id", "string"), C("beat_index", "int"), C("beat_time_s", "double"), C("rr_ms", "double"), C("beat_type", "string")],
    rows: (id, r) => r.beatTimesSec.map((t, i) => ({ patient_id: id, beat_index: i, beat_time_s: t, rr_ms: r.rrMs[i] ?? null, beat_type: r.beatTypes[i] })) },
  steps: { columns: [C("patient_id", "string"), C("day", "int"), C("steps", "int")],
    rows: (id, r) => r.dailyTotals.map((s, d) => ({ patient_id: id, day: d + 1, steps: s })) },
};

export const EXPORT_SIGNALS = Object.keys(SPEC);

/** One signal for every patient in the cohort (patient-derived rhythm/apnea/baselines flow in via the registry). */
export function signalsTable(name, q) {
  if (!SIGNALS[name] || !SPEC[name]) throw new RangeError(`unknown signal: ${name}. Available: ${EXPORT_SIGNALS.join(", ")}`);
  const params = cohortParams(q, [name]);
  const spec = SPEC[name];
  const chunks = (function* () {
    for (const p of cohortPatients(params)) {
      const { result } = runSignal(name, q, { seed: p.seed, patient: p });
      yield spec.rows(p.id, result);
    }
  })();
  return { name: `signals-${name}`, columns: spec.columns, chunks, n: params.n };
}

export const EXPORT_SCHEMAS = { patients: PATIENT_COLUMNS, signals: Object.fromEntries(Object.entries(SPEC).map(([k, v]) => [k, v.columns])) };
