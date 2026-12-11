"use client";
import * as React from "react";
import { Check, Copy } from "lucide-react";
import { cn } from "@/lib/utils";

/** Monospace block with a copy button. Long content scrolls instead of growing the page. */
export function CodeBlock({ code, language, maxHeight = 360, className }: { code: string; language?: string; maxHeight?: number; className?: string }) {
  const [copied, setCopied] = React.useState(false);
  const onCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable (insecure context): ignore */
    }
  };
  return (
    <div className={cn("relative rounded-md border border-border bg-surface-2", className)}>
      <div className="flex items-center justify-between border-b border-border px-3 py-1.5 text-xs text-muted">
        <span className="font-mono">{language ?? "text"}</span>
        <button type="button" onClick={onCopy} className="inline-flex cursor-pointer items-center gap-1 rounded px-1.5 py-0.5 hover:text-text" aria-label="Copy to clipboard">
          {copied ? <Check aria-hidden className="h-3.5 w-3.5 text-success" /> : <Copy aria-hidden className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre tabIndex={0} className="overflow-auto p-3 font-mono text-xs leading-relaxed" style={{ maxHeight }}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
