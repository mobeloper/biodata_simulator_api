// Make generator output safe for an LLM context window: long numeric arrays are cut to a preview and summarized.
const isNumArray = (a) => Array.isArray(a) && a.length > 0 && a.every((v) => v === null || typeof v === "number");
const stats = (a) => {
  const v = a.filter((x) => typeof x === "number");
  if (!v.length) return null;
  const mean = v.reduce((s, x) => s + x, 0) / v.length;
  const r = (x) => Math.round(x * 1e4) / 1e4;
  return { min: r(Math.min(...v)), max: r(Math.max(...v)), mean: r(mean), n: a.length, missing: a.length - v.length };
};

/**
 * Returns a copy where every array longer than maxItems is replaced by its first maxItems items; numeric arrays also get
 * summary stats. `_truncated` lists what was cut (path -> {total, shown}) so the caller knows data is missing.
 * maxItems = 0 drops numeric arrays entirely (stats only).
 */
export function previewShape(value, maxItems = 100) {
  const truncated = {}, summaries = {};
  const walk = (v, p) => {
    if (Array.isArray(v)) {
      if (isNumArray(v) && v.length > maxItems) {
        truncated[p] = { total: v.length, shown: maxItems };
        summaries[p] = stats(v);
        return v.slice(0, maxItems);
      }
      if (!isNumArray(v) && v.length > Math.max(maxItems, 50)) { truncated[p] = { total: v.length, shown: Math.max(maxItems, 50) }; return v.slice(0, Math.max(maxItems, 50)).map((x, i) => walk(x, `${p}[${i}]`)); }
      return v.map((x, i) => walk(x, `${p}[${i}]`));
    }
    if (v && typeof v === "object") return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, walk(x, p ? `${p}.${k}` : k)]));
    return v;
  };
  const out = walk(value, "");
  if (Object.keys(truncated).length) { out._truncated = truncated; out._stats = summaries; out._note = "Arrays were shortened for context size. Raise max_samples, or use export_dataset_file to write the full data to a file."; }
  return out;
}

export const MAX_TEXT_CHARS = 150_000;
export function jsonText(value, { maxChars = MAX_TEXT_CHARS } = {}) {
  const s = JSON.stringify(value, null, 1);
  if (s.length > maxChars) throw new RangeError(`result is ${s.length} characters (limit ${maxChars}); reduce durationSec, fs, n or the number of signals, or use export_dataset_file`);
  return s;
}
