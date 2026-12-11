import type { Params } from "./engine";

/** Views are shareable: every parameter lives in the query string and only non-default values are written. */
const NUMERIC = /^-?\d+(\.\d+)?$/;

export function coerce(v: string): string | number {
  return NUMERIC.test(v) ? Number(v) : v;
}

export function paramsFromSearch(search: URLSearchParams | string, defaults: Params): Params {
  const sp = typeof search === "string" ? new URLSearchParams(search) : search;
  const out: Params = { ...defaults };
  sp.forEach((v, k) => { if (v !== "") out[k] = coerce(v); });
  return out;
}

export function searchFromParams(params: Params, defaults: Params): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) {
    if (v === undefined || v === "" || defaults[k] === v) continue;
    sp.set(k, String(v));
  }
  const q = sp.toString();
  return q ? `?${q}` : "";
}
