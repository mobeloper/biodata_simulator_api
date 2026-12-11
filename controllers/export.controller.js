import { once } from "node:events";
import { patientsTable, signalsTable, cohortParams, EXPORT_SIGNALS, EXPORT_SCHEMAS } from "../formatters/export/tables.js";
import { FORMATS, csvHeader, csvChunk, ndjsonChunk, jsonLines, parquetBuffer } from "../formatters/export/writers.js";
import { STYLES, STYLE_FN } from "../formatters/export/llm.js";

const MAX_ROWS = { csv: 5_000_000, ndjson: 5_000_000, jsonl: 5_000_000, parquet: 2_000_000 };
const params = (req) => ({ ...req.query, ...(req.body && typeof req.body === "object" ? req.body : {}) });

async function sendTable(res, table, format, n, style = "records") {
    const fmt = FORMATS[format];
    // Generate the first chunk before sending headers, so bad parameters become a clean 400 instead of a broken stream.
    const first = table.chunks.next();
    const firstRows = first.done ? [] : first.value;
    if (firstRows.length * n > MAX_ROWS[format]) {
        throw new RangeError(`export would be about ${firstRows.length * n} rows (max ${MAX_ROWS[format]} for ${format}); reduce n, durationSec or fs`);
    }
    res.status(200).set({
        "Content-Type": fmt.type,
        "Content-Disposition": `attachment; filename="${table.name}.${fmt.ext}"`,
        "X-Synthetic-Data": "true",
    });
    if (format === "parquet") return void res.end(parquetBuffer(table.columns, table.chunks, firstRows));
    const write = async (s) => { if (s && !res.write(s) && !res.destroyed) await once(res, "drain"); };
    const styleFn = STYLE_FN[style];
    const encode = format === "csv" ? (rows) => csvChunk(table.columns, rows)
        : styleFn ? (rows) => jsonLines(rows.map(styleFn))
        : (rows) => ndjsonChunk(table.columns, rows);
    try {
        if (format === "csv") await write(csvHeader(table.columns));
        await write(encode(firstRows));
        for (const rows of table.chunks) { if (res.destroyed) return; await write(encode(rows)); }
        res.end();
    } catch (error) { res.destroy(error); }
}

const exporter = (makeTable) => async (req, res) => {
    try {
        const p = { ...params(req), ...req.params };
        const format = String(p.format ?? "csv").toLowerCase();
        if (!FORMATS[format]) throw new RangeError(`format must be one of ${Object.keys(FORMATS).join("|")}`);
        const style = String(p.style ?? "records").toLowerCase();
        if (!STYLES.includes(style)) throw new RangeError(`style must be one of ${STYLES.join("|")}`);
        const table = makeTable(p);
        if (style !== "records" && format !== "jsonl") throw new RangeError("style=text|chat requires format=jsonl");
        if (style !== "records" && table.kind !== "patients") throw new RangeError("style=text|chat is only available for /v1/export/patients (signals are numeric time series; use style=records)");
        await sendTable(res, table, format, cohortParams(p).n, style);
    } catch (error) {
        if (!res.headersSent) res.status(error instanceof RangeError ? 400 : 500).json({ message: error.message });
        else res.destroy(error);
    }
};

// GET|POST /v1/export/patients?format=csv|ndjson|parquet&n=1000&seed=1&ageMin=&ageMax=&femalePct=&mix=type2_diabetes:0.2,hypertension:0.3&severity=
export const exportPatients = exporter((p) => patientsTable(p));
// GET|POST /v1/export/signals/:name?format=...&n=&durationSec=&fs=&... (one signal for every patient in the cohort)
export const exportSignals = exporter((p) => signalsTable(p.name, p));

export const exportInfo = (req, res) => res.json({
    formats: Object.keys(FORMATS), signals: EXPORT_SIGNALS,
    endpoints: ["/v1/export/patients", "/v1/export/signals/:name"],
    styles: { records: "one JSON object per row (default)", text: "jsonl only, patients only: {id, text, metadata} clinical narrative for retrieval/embeddings", chat: "jsonl only, patients only: {messages:[system,user,assistant]} with the ground-truth condition as the answer" },
    schemas: EXPORT_SCHEMAS,
    cohortParams: ["n (1-50000)", "seed", "ageMin", "ageMax", "femalePct", "mix=condition:fraction,...", "severity"],
    maxRows: MAX_ROWS,
});
