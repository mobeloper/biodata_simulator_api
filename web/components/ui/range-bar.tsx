import { rangeBarLayout, type RangeStatus } from "@/lib/range-bar";
import { cn, fmt } from "@/lib/utils";

export interface RangeBarProps {
  value: number;
  low: number;
  high: number;
  label?: string;
  unit?: string;
  className?: string;
}

function MarkerShape({ status }: { status: RangeStatus }) {
  // Shape encodes status independently of colour: circle = normal, left triangle = low, right triangle = high.
  if (status === "low") {
    return (
      <svg aria-hidden viewBox="0 0 12 12" className="h-3 w-3">
        <polygon points="1,6 10.5,1 10.5,11" fill="currentColor" stroke="var(--surface)" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }
  if (status === "high") {
    return (
      <svg aria-hidden viewBox="0 0 12 12" className="h-3 w-3">
        <polygon points="11,6 1.5,1 1.5,11" fill="currentColor" stroke="var(--surface)" strokeWidth="1.2" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    <svg aria-hidden viewBox="0 0 12 12" className="h-3 w-3">
      <circle cx="6" cy="6" r="4.5" fill="currentColor" stroke="var(--surface)" strokeWidth="1.5" />
    </svg>
  );
}

/**
 * Bullet-style horizontal range bar: shows the normal range as a bounded band and the value
 * as a shape-coded marker (circle when in range, directional triangle when low/high).
 */
export function RangeBar({ value, low, high, label, unit, className }: RangeBarProps) {
  const layout = rangeBarLayout(value, low, high);
  const relation = layout.status === "normal" ? "within" : layout.status === "low" ? "below" : "above";
  const unitSuffix = unit ? ` ${unit}` : "";
  const ariaLabel = `${label ? `${label}: ` : ""}${fmt(value, 1)}${unitSuffix}, ${relation} normal range ${fmt(low, 0)} to ${fmt(high, 0)}${layout.clamped ? " (clamped to axis)" : ""}`;

  return (
    <div role="img" aria-label={ariaLabel} className={cn("px-1.5", className)}>
      <div className="relative flex h-4 w-full items-center">
        <div aria-hidden className="relative h-2 w-full overflow-hidden rounded-full border border-border bg-surface-2">
          <div
            className="absolute inset-y-0 border-x-2 border-primary/70 bg-primary/20"
            style={{ left: `${layout.bandStartPct}%`, width: `${layout.bandWidthPct}%` }}
          />
        </div>
        <span
          aria-hidden
          className={cn(
            "pointer-events-none absolute top-1/2 -translate-x-1/2 -translate-y-1/2",
            layout.status === "normal" ? "text-primary" : "text-warning",
          )}
          style={{ left: `${layout.markerPct}%` }}
        >
          <MarkerShape status={layout.status} />
        </span>
      </div>
    </div>
  );
}
