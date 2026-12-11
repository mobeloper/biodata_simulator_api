import * as React from "react";
import { cn } from "@/lib/utils";

/** Label + control + optional hint, wired with htmlFor/aria-describedby. */
export function Field({ id, label, hint, children, className }: { id: string; label: string; hint?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <label htmlFor={id} className="text-sm font-medium">{label}</label>
      {children}
      {hint ? <p id={`${id}-hint`} className="text-xs leading-snug text-muted">{hint}</p> : null}
    </div>
  );
}

export function Input({ className, ...props }: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn("tabular h-10 w-full rounded-md border border-border bg-surface px-3 text-sm placeholder:text-muted hover:bg-surface-2 focus-visible:bg-surface", className)}
      {...props}
    />
  );
}
