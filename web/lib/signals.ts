import { SIGNAL_IDS, type Params, type SignalResult } from "./engine";
import { inferChartModel, type ChartModel, type Overlay } from "./chart-model";

/**
 * Declarative manifest: one entry per signal for the polish the engine cannot know (category, description,
 * which parameters apply, label overlays). Signals missing from this list still work: they get a generic
 * definition and a chart inferred from the shape of the result. To polish a new signal, add ONE entry here.
 */
export type Category = "Cardio" | "Respiratory" | "Metabolic" | "Neuro" | "Activity" | "Other";
export const CATEGORIES: Category[] = ["Cardio", "Respiratory", "Metabolic", "Neuro", "Activity", "Other"];

export interface SignalDef {
  id: string;
  title: string;
  category: Category;
  blurb: string;
  /** engine/OpenAPI parameter names that apply (patient params seed/age/sex/condition/severity are always shown) */
  params: string[];
  /** parameters for the gallery sparkline and the explorer's first view (kept small and fast) */
  defaults: Params;
  overlays?: (r: SignalResult) => Overlay[];
}

const nums = (v: unknown): number[] => (Array.isArray(v) ? v.filter((x): x is number => typeof x === "number") : []);
const seconds = (idx: number[], fs: number | undefined) => idx.map((i) => i / (fs ?? 1));
const lab = (r: SignalResult) => (r.labels ?? {}) as Record<string, unknown>;
const bands = (events: unknown): [number, number][] =>
  (Array.isArray(events) ? events : []).flatMap((e) => (e && typeof e === "object" && "start" in e && "end" in e ? [[Number((e as { start: number }).start), Number((e as { end: number }).end)] as [number, number]] : []));

const apnea = (r: SignalResult): Overlay[] => [{ id: "apnea", label: "Apnea events", kind: "band", color: "signal-2", bands: bands(lab(r).apneaEvents) }];
const rPeaks = (r: SignalResult): Overlay[] => [{ id: "r", label: "R peaks", kind: "marker", color: "marker", at: seconds(nums(lab(r).rPeaks), r.fs) }];
const sysPeaks = (r: SignalResult): Overlay[] => [{ id: "sys", label: "Systolic peaks", kind: "marker", color: "marker", at: seconds(nums(lab(r).systolicPeaks), r.fs) }];

export const MANIFEST: SignalDef[] = [
  { id: "ecg", title: "ECG", category: "Cardio", blurb: "Single-lead electrocardiogram with sinus, AFib, VT, PVC and PAC rhythms.", params: ["hr", "rhythm", "durationSec", "fs", "noise", "ectopicRate", "lead"], defaults: { durationSec: 6, fs: 250 }, overlays: rPeaks },
  { id: "ecg12", title: "12-lead ECG", category: "Cardio", blurb: "Standard 12 leads from one set of beats, with lead-specific morphology.", params: ["hr", "rhythm", "durationSec", "fs", "noise", "ectopicRate"], defaults: { durationSec: 4, fs: 250 }, overlays: rPeaks },
  { id: "ppg", title: "PPG", category: "Cardio", blurb: "Photoplethysmogram pulse wave that shares beat times with the ECG.", params: ["hr", "rhythm", "durationSec", "fs", "noise", "ectopicRate"], defaults: { durationSec: 8, fs: 100 }, overlays: sysPeaks },
  { id: "hrv", title: "Heart-rate variability", category: "Cardio", blurb: "RR-interval tachogram with SDNN, RMSSD and pNN50 from the same beats.", params: ["hr", "rhythm", "durationSec", "ectopicRate"], defaults: { durationSec: 120 } },
  { id: "bp", title: "Blood pressure", category: "Cardio", blurb: "Arterial pressure waveform with per-beat systolic and diastolic values.", params: ["hr", "rhythm", "sbp", "dbp", "durationSec", "fs", "noise", "ectopicRate"], defaults: { durationSec: 8, fs: 125 }, overlays: sysPeaks },
  { id: "resp", title: "Respiration", category: "Respiratory", blurb: "Breathing waveform with apnea events shared with SpO2.", params: ["rr", "apneaIndex", "durationSec", "fs", "noise"], defaults: { durationSec: 60, fs: 25 }, overlays: apnea },
  { id: "spirometry", title: "Spirometry", category: "Respiratory",
    blurb: "One forced expiration in adults aged 18–85. Compare volume over time and flow against volume for healthy, COPD or asthma profiles.",
    params: ["heightCm", "bronchodilator"], defaults: { bronchodilator: "pre" },
    overlays: () => [{ id: "fev1", label: "FEV₁ marker", kind: "marker", color: "marker", at: [1] }] },
  { id: "spo2", title: "SpO2", category: "Respiratory", blurb: "Oxygen saturation that dips after each apnea event.", params: ["baseline", "apneaIndex", "durationSec", "fs", "dropoutRate"], defaults: { durationSec: 300, fs: 1, apneaIndex: 20 }, overlays: apnea },
  { id: "cgm", title: "Continuous glucose", category: "Metabolic", blurb: "CGM readings with meals, insulin and sensor lag for type 1, type 2 and prediabetes.", params: ["cgmCondition", "days", "intervalMin", "noise", "dropoutRate"], defaults: { days: 2 }, overlays: (r) => [{ id: "meals", label: "Meals", kind: "marker", color: "signal-5", at: (Array.isArray(lab(r).meals) ? (lab(r).meals as { tMin: number }[]) : []).map((m) => m.tMin / 60) }] },
  { id: "eeg", title: "EEG", category: "Neuro", blurb: "Brain-wave bands for wake, drowsy, N1-N3, REM and 3 Hz spike-wave states.", params: ["state", "durationSec", "fs", "noise"], defaults: { durationSec: 8, fs: 128 }, overlays: (r) => [{ id: "events", label: "Events (spindles, seizure)", kind: "band", color: "signal-3", bands: bands(lab(r).events) }] },
  { id: "accel", title: "Accelerometer", category: "Activity", blurb: "Three-axis motion for rest, walking and running with labelled steps.", params: ["activity", "durationSec", "fs", "noise"], defaults: { activity: "walk", durationSec: 10, fs: 50 }, overlays: (r) => [{ id: "steps", label: "Steps", kind: "marker", color: "marker", at: nums(lab(r).stepTimes) }] },
  { id: "steps", title: "Daily steps", category: "Activity", blurb: "Step counts per day by age and activity level.", params: ["days", "activityLevel"], defaults: { days: 14 } },
];

const byId = new Map(MANIFEST.map((d) => [d.id, d]));
const titleCase = (s: string) => s.replace(/[-_]/g, " ").replace(/^./, (c) => c.toUpperCase());

/** Every signal the engine exposes, polished where the manifest knows it, generic otherwise. */
let cache: SignalDef[] | undefined;
export function getSignalDefs(): SignalDef[] {
  cache ??= SIGNAL_IDS.map((id) => byId.get(id) ?? {
    id,
    title: titleCase(id),
    category: "Other" as Category,
    blurb: "Generated by the engine. Add a manifest entry in web/lib/signals.ts to describe it here.",
    params: ["durationSec", "fs", "noise"],
    defaults: {},
  });
  return cache;
}

export function getSignalDef(id: string): SignalDef | undefined {
  return getSignalDefs().find((d) => d.id === id);
}

/** Chart for a result: inferred from its shape, plus any overlays the manifest defines for this signal. */
export function chartFor(def: SignalDef, result: SignalResult): ChartModel | null {
  const model = inferChartModel(result);
  if (!model) return null;
  return { ...model, overlays: def.overlays ? def.overlays(result) : [] };
}
