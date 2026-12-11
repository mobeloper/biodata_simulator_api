"use client";
import * as React from "react";
import { SignalCard } from "./signal-card";
import { CATEGORIES, type Category } from "@/lib/signals";
import { cn } from "@/lib/utils";
import type { Params } from "@/lib/engine";

export interface GalleryDef { id: string; title: string; category: Category; blurb: string; defaults: Params }

export function SignalGallery({ defs }: { defs: GalleryDef[] }) {
  const [cat, setCat] = React.useState<Category | "All">("All");
  const present = CATEGORIES.filter((c) => defs.some((d) => d.category === c));
  const shown = cat === "All" ? defs : defs.filter((d) => d.category === cat);
  const chip = (active: boolean) => cn("cursor-pointer rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors", active ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-muted hover:text-text");
  return (
    <div>
      <div role="group" aria-label="Filter by category" className="mb-6 flex flex-wrap gap-2">
        <button type="button" aria-pressed={cat === "All"} className={chip(cat === "All")} onClick={() => setCat("All")}>All ({defs.length})</button>
        {present.map((c) => (
          <button key={c} type="button" aria-pressed={cat === c} className={chip(cat === c)} onClick={() => setCat(c)}>
            {c} ({defs.filter((d) => d.category === c).length})
          </button>
        ))}
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((d) => <SignalCard key={d.id} def={d} />)}
      </div>
    </div>
  );
}
