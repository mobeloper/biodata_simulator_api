import { cn } from "@/lib/utils";

export interface MetricTileProps {
  label: string;
  value: string;
  unit?: string;
  hint?: string;
  badge?: React.ReactNode;
  tone?: "default" | "warning" | "danger";
  className?: string;
  children?: React.ReactNode;
}

/** A single big number, in the style of a patient monitor readout. */
export function MetricTile({ label, value, unit, hint, badge, tone = "default", className, children }: MetricTileProps) {
  return (
    <div className={cn("rounded-md border border-border bg-surface p-4", className)}>
      <div className="flex items-start justify-between gap-2">
        <div className="text-xs font-medium uppercase tracking-wide text-muted">{label}</div>
        {badge ? <div className="shrink-0">{badge}</div> : null}
      </div>
      <div className="mt-1 flex items-baseline gap-1.5">
        <span className={cn("tabular font-mono text-2xl font-semibold", tone === "warning" && "text-warning", tone === "danger" && "text-danger")}>{value}</span>
        {unit ? <span className="text-sm text-muted">{unit}</span> : null}
      </div>
      {hint ? <div className="mt-1 text-xs text-muted">{hint}</div> : null}
      {children ? <div className="mt-2.5">{children}</div> : null}
    </div>
  );
}
