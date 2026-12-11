import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/** Format a number for display: stable decimals, no trailing noise. */
export function fmt(n: number | null | undefined, digits = 1): string {
  if (n === null || n === undefined || Number.isNaN(n)) return "–";
  return Number.isInteger(n) ? String(n) : n.toFixed(digits);
}

export const GITHUB_URL = "https://github.com/mobeloper/biodata_simulator_api";
export const DOCS_URL = `${GITHUB_URL}#readme`;
