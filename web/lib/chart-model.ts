import type { SignalResult } from "./engine";

/** A normalized description of what to plot, independent of the chart library. */
export interface Channel { id: string; label: string; y: (number | null)[] }
export interface Overlay {
  id: string;
  label: string;
  kind: "marker" | "band";
  /** CSS token name (without --), resolved at draw time so themes apply */
  color: "marker" | "signal-2" | "signal-3" | "signal-5" | "primary";
  at?: number[];
  bands?: [number, number][];
}
export interface ChartModel {
  kind: "line" | "bars";
  layout: "single" | "stack" | "grid";
  x: number[];
  xLabel: string;
  yLabel: string;
  channels: Channel[];
  overlays: Overlay[];
  flowVolume?: ChartModel;
}

const range = (n: number, f: (i: number) => number) => Array.from({ length: n }, (_, i) => f(i));

/**
 * Infer a chart from the SHAPE of a result, so a signal added to the engine renders without UI work.
 * Per-signal polish (overlays) is added by the manifest in signals.ts.
 */
export function inferChartModel(r: SignalResult): ChartModel | null {
  const unit = r.unit ? ` (${r.unit})` : "";
  if (r.volumeL && r.flowLps && r.fs) {
    return {
      kind: "line", layout: "single", x: range(r.volumeL.length, (i) => i / r.fs!),
      xLabel: "Time (s)", yLabel: "Expired volume (L)",
      channels: [{ id: "volume", label: "Volume", y: r.volumeL }], overlays: [],
      flowVolume: {
        kind: "line", layout: "single", x: r.volumeL, xLabel: "Expired volume (L)", yLabel: "Flow (L/s)",
        channels: [{ id: "flow", label: "Expiratory flow", y: r.flowLps }], overlays: [],
      },
    };
  }
  if (r.leads) {
    const ids = r.leadOrder ?? Object.keys(r.leads);
    const n = r.leads[ids[0]].length;
    return { kind: "line", layout: ids.length >= 6 ? "grid" : "stack", x: range(n, (i) => i / (r.fs ?? 1)), xLabel: "Time (s)", yLabel: `Amplitude${unit}`, channels: ids.map((id) => ({ id, label: id, y: r.leads![id] })), overlays: [] };
  }
  if (r.axes) {
    const ids = Object.keys(r.axes);
    const n = r.axes[ids[0]].length;
    return { kind: "line", layout: "stack", x: range(n, (i) => i / (r.fs ?? 1)), xLabel: "Time (s)", yLabel: `Acceleration${unit}`, channels: ids.map((id) => ({ id, label: id.toUpperCase(), y: r.axes![id] })), overlays: [] };
  }
  if (r.samples) {
    return { kind: "line", layout: "single", x: range(r.samples.length, (i) => i / (r.fs ?? 1)), xLabel: "Time (s)", yLabel: `Amplitude${unit}`, channels: [{ id: "signal", label: "Signal", y: r.samples }], overlays: [] };
  }
  if (r.values && r.timestamps) {
    const step = (r.intervalMin ?? 5) / 60;
    return { kind: "line", layout: "single", x: range(r.values.length, (i) => i * step), xLabel: "Time (hours)", yLabel: `Reading${unit}`, channels: [{ id: "values", label: "Readings", y: r.values }], overlays: [] };
  }
  if (r.rrMs && r.beatTimesSec) {
    return { kind: "line", layout: "single", x: r.beatTimesSec.slice(0, r.rrMs.length), xLabel: "Time (s)", yLabel: "RR interval (ms)", channels: [{ id: "rr", label: "RR interval", y: r.rrMs }], overlays: [] };
  }
  if (r.dailyTotals) {
    return { kind: "bars", layout: "single", x: range(r.dailyTotals.length, (i) => i + 1), xLabel: "Day", yLabel: "Steps", channels: [{ id: "steps", label: "Steps per day", y: r.dailyTotals }], overlays: [] };
  }
  return null;
}

/** Value of the first channel at x (nearest sample), used to place markers on the trace. */
export function yAt(model: ChartModel, channel: number, x: number): number | null {
  const xs = model.x;
  if (!xs.length) return null;
  let lo = 0, hi = xs.length - 1;
  while (lo < hi) { const mid = (lo + hi) >> 1; if (xs[mid] < x) lo = mid + 1; else hi = mid; }
  const i = lo > 0 && Math.abs(xs[lo - 1] - x) < Math.abs(xs[lo] - x) ? lo - 1 : lo;
  return model.channels[channel]?.y[i] ?? null;
}
