import { cn } from "@/lib/utils";

export interface BarItem { label: string; value: number }

/** Dependency-free horizontal bars. Values are plain numbers; `total` sets the 100% mark. Accessible as a list. */
export function BarChart({ items, total, unit = "", className }: { items: BarItem[]; total?: number; unit?: string; className?: string }) {
  const max = total ?? Math.max(...items.map((i) => i.value), 1);
  return (
    <ul className={cn("flex flex-col gap-2", className)}>
      {items.map((i) => (
        <li key={i.label} className="grid grid-cols-[minmax(0,10rem)_1fr_auto] items-center gap-3 text-sm">
          <span className="break-words leading-tight text-muted">{i.label}</span>
          <span className="h-2.5 overflow-hidden rounded-full bg-surface-2" aria-hidden>
            <span className="block h-full rounded-full bg-primary" style={{ width: `${Math.min(100, (i.value / max) * 100)}%` }} />
          </span>
          <span className="tabular font-mono text-xs">{i.value}{unit}</span>
        </li>
      ))}
    </ul>
  );
}
