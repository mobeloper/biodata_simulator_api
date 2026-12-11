import fs from "node:fs";
import path from "node:path";
import { FORMATS, MAX_ROWS, csvHeader, csvChunk, ndjsonChunk, jsonLines, parquetBuffer } from "./writers.js";
import { STYLE_FN } from "./llm.js";

/**
 * Write an export table to a file inside `dir` (never outside it: the name is sanitized to a plain file name).
 * Returns { path, rows, bytes, columns }.
 */
export function writeTableFile(table, { format, dir, name, n, style = "records" }) {
  const fmt = FORMATS[format];
  if (!fmt) throw new RangeError(`format must be one of ${Object.keys(FORMATS).join("|")}`);
  const first = table.chunks.next();
  const firstRows = first.done ? [] : first.value;
  const estimate = firstRows.length * n;
  if (estimate > MAX_ROWS[format]) throw new RangeError(`export would be about ${estimate} rows (max ${MAX_ROWS[format]} for ${format}); reduce n, durationSec or fs`);
  const safe = String(name || table.name).toLowerCase().replace(/[^a-z0-9._-]+/g, "-").replace(/^[.-]+/, "").slice(0, 80) || "export";
  fs.mkdirSync(dir, { recursive: true });
  const file = path.join(path.resolve(dir), `${safe}.${fmt.ext}`);
  let rows = 0;
  if (format === "parquet") {
    rows = firstRows.length;
    const counting = (function* () { for (const c of table.chunks) { rows += c.length; yield c; } })();
    fs.writeFileSync(file, parquetBuffer(table.columns, counting, firstRows));
  } else {
    const styleFn = STYLE_FN[style];
    const encode = format === "csv" ? (r) => csvChunk(table.columns, r) : styleFn ? (r) => jsonLines(r.map(styleFn)) : (r) => ndjsonChunk(table.columns, r);
    const fd = fs.openSync(file, "w");
    try {
      if (format === "csv") fs.writeSync(fd, csvHeader(table.columns));
      fs.writeSync(fd, encode(firstRows)); rows += firstRows.length;
      for (const chunk of table.chunks) { fs.writeSync(fd, encode(chunk)); rows += chunk.length; }
    } finally { fs.closeSync(fd); }
  }
  return { path: file, rows, bytes: fs.statSync(file).size, columns: table.columns.map((c) => c.name) };
}
