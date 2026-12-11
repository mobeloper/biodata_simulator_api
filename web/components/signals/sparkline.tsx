import { cn } from "@/lib/utils";

/** Tiny dependency-free SVG line for the gallery and the home page. Min/max bucketing keeps it light for long signals. */
export function Sparkline({ values, className, strokeWidth = 1.5, label }: { values: (number | null)[]; className?: string; strokeWidth?: number; label?: string }) {
  const W = 240, H = 56, MAX_POINTS = 240;
  const clean = values.map((v) => (typeof v === "number" && Number.isFinite(v) ? v : null));
  const buckets = Math.min(MAX_POINTS, clean.length);
  const per = clean.length / buckets;
  const pts: number[] = [];
  for (let b = 0; b < buckets; b++) {
    const slice = clean.slice(Math.floor(b * per), Math.max(Math.floor((b + 1) * per), Math.floor(b * per) + 1)).filter((v): v is number => v !== null);
    if (!slice.length) { pts.push(NaN); continue; }
    pts.push(slice.reduce((a, c) => a + c, 0) / slice.length);
  }
  const finite = pts.filter((v) => !Number.isNaN(v));
  const min = Math.min(...finite), max = Math.max(...finite);
  const span = max - min || 1;
  let d = "";
  pts.forEach((v, i) => {
    if (Number.isNaN(v)) return;
    const x = (i / Math.max(buckets - 1, 1)) * W;
    const y = H - 4 - ((v - min) / span) * (H - 8);
    d += `${d === "" || Number.isNaN(pts[i - 1]) ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
  });
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" role={label ? "img" : undefined} aria-label={label} aria-hidden={label ? undefined : true} className={cn("h-14 w-full", className)}>
      <path d={d} fill="none" stroke="var(--trace)" strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
