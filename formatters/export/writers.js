import { parquetWriteBuffer } from "hyparquet-writer";

export const MAX_ROWS = { csv: 5_000_000, ndjson: 5_000_000, jsonl: 5_000_000, parquet: 2_000_000 };

export const FORMATS = {
  csv: { type: "text/csv; charset=utf-8", ext: "csv" },
  ndjson: { type: "application/x-ndjson; charset=utf-8", ext: "ndjson" },
  jsonl: { type: "application/jsonl; charset=utf-8", ext: "jsonl" }, // same lines as ndjson, plus optional LLM styles (see llm.js)
  parquet: { type: "application/vnd.apache.parquet", ext: "parquet" },
};

const csvCell = (v) => {
  if (v === null || v === undefined) return "";
  if (typeof v === "boolean") return v ? "true" : "false";
  const s = String(v);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** RFC 4180 CSV: header row, CRLF line endings, quotes only where needed, empty cell = missing. */
export function csvHeader(columns) { return columns.map((c) => csvCell(c.name)).join(",") + "\r\n"; }
export function csvChunk(columns, rows) { return rows.map((r) => columns.map((c) => csvCell(r[c.name])).join(",") + "\r\n").join(""); }

/** One JSON object per line; missing values are null. */
export function ndjsonChunk(columns, rows) {
  return rows.map((r) => JSON.stringify(Object.fromEntries(columns.map((c) => [c.name, r[c.name] ?? null])))).join("\n") + (rows.length ? "\n" : "");
}

const PARQUET_TYPE = { string: "STRING", int: "INT32", double: "DOUBLE", bool: "BOOLEAN" };

/** Parquet needs whole columns, so this materializes the table. Returns a Buffer. */
export function parquetBuffer(columns, chunkIter, firstChunk) {
  const data = columns.map(() => []);
  const add = (rows) => { for (const r of rows) columns.forEach((c, i) => data[i].push(r[c.name] ?? null)); };
  if (firstChunk) add(firstChunk);
  for (const rows of chunkIter) add(rows);
  const ab = parquetWriteBuffer({ columnData: columns.map((c, i) => ({ name: c.name, data: data[i], type: PARQUET_TYPE[c.type], nullable: true })) });
  return Buffer.from(ab);
}

/** One JSON value per line from arbitrary records (used for the LLM styles). */
export const jsonLines = (records) => records.map((r) => JSON.stringify(r)).join("\n") + (records.length ? "\n" : "");
