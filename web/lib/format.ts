import type { Metrics } from "./engine";

/** Display helpers shared by the explorer tabs. */

const UNIT_SUFFIX: [RegExp, string, string][] = [
  [/Lps$/, "L/s", ""], [/L$/, "L", ""], [/Mgdl$/, "mg/dL", ""], [/Pct$/, "%", ""], [/Ms$/, "ms", ""], [/Bpm$/, "bpm", ""], [/Hz$/, "Hz", ""], [/Spm$/, "steps/min", ""], [/Sec(onds)?$/, "s", ""],
];

const LABEL_OVERRIDES: Record<string, string> = { fev1L: "FEV₁", fvcL: "FVC", pefLps: "PEF", fev1Fvc: "FEV₁/FVC", dominantHz: "Dominant frequency", nnCount: "Normal beats", meanNnMs: "Mean NN interval", meanHrBpm: "Mean heart rate", sdnnMs: "SDNN", rmssdMs: "RMSSD", pnn50: "pNN50", gmiPct: "GMI", cvPct: "Glucose variability (CV)", t90Pct: "Time below 90%" };

export interface MetricItem { key: string; label: string; value: number | string; unit?: string }

const words = (s: string) => s.replace(/([a-z0-9])([A-Z])/g, "$1 $2").replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase());

/** Flatten (one level of nesting) and label a signal's metrics for MetricTile display. */
export function metricItems(metrics: Metrics | undefined): MetricItem[] {
  if (!metrics) return [];
  const out: MetricItem[] = [];
  for (const [k, v] of Object.entries(metrics)) {
    if (v !== null && typeof v === "object") {
      for (const [k2, v2] of Object.entries(v)) out.push({ key: `${k}.${k2}`, label: k === "relativePct" ? `${words(k2)} power` : `${words(k2)} ${words(k).toLowerCase()}`, value: v2, unit: /Pct$/.test(k) ? "%" : undefined });
    } else {
      const hit = UNIT_SUFFIX.find(([re]) => re.test(k));
      out.push({ key: k, label: LABEL_OVERRIDES[k] ?? words(hit ? k.replace(hit[0], "") : k), value: v, unit: hit?.[1] });
    }
  }
  return out;
}

/** Deep copy with long arrays and strings shortened, so a 50,000-sample result can be shown as readable JSON. */
export function truncateDeep(value: unknown, maxItems = 40, maxChars = 200): unknown {
  if (Array.isArray(value)) {
    const head = value.slice(0, maxItems).map((v) => truncateDeep(v, maxItems, maxChars));
    return value.length > maxItems ? [...head, `... ${value.length - maxItems} more (${value.length} total)`] : head;
  }
  if (value && typeof value === "object") return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, truncateDeep(v, maxItems, maxChars)]));
  if (typeof value === "string" && value.length > maxChars) return `${value.slice(0, maxChars)}... (${value.length} characters)`;
  return value;
}

export const prettyJson = (v: unknown) => JSON.stringify(v, null, 2);

/** Shorten long lines (HL7 waveform OBX rows can be thousands of characters). */
export function truncateLines(lines: string[], max = 160): string {
  return lines.map((l) => (l.length > max ? `${l.slice(0, max)}... (${l.length} characters)` : l)).join("\n");
}

export function downloadJson(filename: string, value: unknown) {
  const blob = new Blob([JSON.stringify(value)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}
