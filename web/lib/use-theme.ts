"use client";
import * as React from "react";

const subscribe = (cb: () => void) => {
  const o = new MutationObserver(cb);
  o.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => o.disconnect();
};

/** Current theme, kept in sync with <html data-theme>. Charts use it to re-read the colour tokens. */
export function useTheme(): "light" | "dark" {
  return React.useSyncExternalStore(subscribe, () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"), () => "light");
}

/** Resolve a design token (CSS variable) to a concrete colour string for canvas drawing. */
export function token(name: string): string {
  return getComputedStyle(document.documentElement).getPropertyValue(`--${name}`).trim() || "#888";
}
