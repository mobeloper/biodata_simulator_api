export type RangeStatus = "low" | "normal" | "high";

export interface RangeBarLayout {
  /** Axis minimum in the value's unit. */
  axisMin: number;
  /** Axis maximum in the value's unit. */
  axisMax: number;
  /** Start of the normal-range band as a percentage [0, 100]. */
  bandStartPct: number;
  /** End of the normal-range band as a percentage [0, 100]. */
  bandEndPct: number;
  /** Width of the normal-range band as a percentage [0, 100]. */
  bandWidthPct: number;
  /** Marker position along the axis as a percentage, clamped to [0, 100]. */
  markerPct: number;
  /** Whether the value falls below, within, or above [low, high]. */
  status: RangeStatus;
  /** Set when the value extends past the visible axis bounds and is clamped to 0% or 100%. */
  clamped: "low" | "high" | null;
}

/**
 * Compute bullet-bar percentages for a value against its [low, high] normal range.
 * Defaults to extending half the normal span on each side so the normal band sits at 25%–75%.
 * Values outside [axisMin, axisMax] clamp to 0% or 100% and set `clamped`.
 */
export function rangeBarLayout(
  value: number,
  low: number,
  high: number,
  bounds?: { min?: number; max?: number },
): RangeBarLayout {
  const lo = Math.min(low, high);
  const hi = Math.max(low, high);
  const span = hi - lo;
  const pad = span > 0 ? span * 0.5 : Math.max(Math.abs(lo) * 0.1, 1);

  const axisMin = bounds?.min ?? lo - pad;
  const axisMax = bounds?.max ?? hi + pad;
  const axisSpan = axisMax - axisMin;

  const clampPct = (p: number) => (Number.isFinite(p) ? Math.max(0, Math.min(100, p)) : 50);
  const toPct = (v: number) => (axisSpan > 0 ? clampPct(((v - axisMin) / axisSpan) * 100) : 50);

  const bandStartPct = toPct(lo);
  const bandEndPct = toPct(hi);
  const bandWidthPct = Math.max(0, bandEndPct - bandStartPct);
  const markerPct = toPct(value);

  const status: RangeStatus = value < lo ? "low" : value > hi ? "high" : "normal";
  const clamped: "low" | "high" | null = value < axisMin ? "low" : value > axisMax ? "high" : null;

  return { axisMin, axisMax, bandStartPct, bandEndPct, bandWidthPct, markerPct, status, clamped };
}
