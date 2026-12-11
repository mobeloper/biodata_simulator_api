import { cn } from "@/lib/utils";

/** Pulse mark: a heartbeat line in a rounded square. Decorative; the wordmark carries the name. */
export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2.5 font-semibold tracking-tight", className)}>
      <svg aria-hidden width="28" height="28" viewBox="0 0 28 28" fill="none">
        <rect width="28" height="28" rx="8" fill="var(--primary)" />
        <path d="M4 15h5l2.5-6 4 11 2.5-5H24" stroke="var(--primary-fg)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span>Biodata<span className="text-muted font-normal"> Simulator</span></span>
    </span>
  );
}
