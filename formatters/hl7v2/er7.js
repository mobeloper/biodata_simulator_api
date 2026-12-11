// HL7 v2 ER7 (pipe-delimited) helpers: escaping, segment building, parsing, MLLP framing.
export const SEP = { field: "|", comp: "^", rep: "~", esc: "\\", sub: "&" };
export const ENCODING_CHARS = "^~\\&";
export const SEGMENT_TERMINATOR = "\r";
export const MLLP = { start: 0x0b, end: 0x1c, cr: 0x0d };

/** Escape reserved characters inside a text value. */
export const esc = (v) => String(v ?? "")
  .replace(/\\/g, "\\E\\").replace(/\|/g, "\\F\\").replace(/\^/g, "\\S\\").replace(/~/g, "\\R\\").replace(/&/g, "\\T\\")
  .replace(/\r?\n/g, "\\.br\\");

export const unesc = (v) => String(v).replace(/\\\.br\\/g, "\n").replace(/\\F\\/g, "|").replace(/\\S\\/g, "^").replace(/\\R\\/g, "~").replace(/\\T\\/g, "&").replace(/\\E\\/g, "\\");

/** Join components (already escaped) into a field. */
export const comp = (...parts) => parts.map((p) => p ?? "").join(SEP.comp).replace(/\^+$/, "");

/** Coded element CWE: code^text^codingSystem */
export const cwe = (code, text, system) => comp(esc(code), esc(text), esc(system));

/** HL7 timestamp from an ISO date-time: YYYYMMDDHHMMSS+0000 (UTC). */
export function ts(iso) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) throw new RangeError("invalid date");
  const p = (n, l = 2) => String(n).padStart(l, "0");
  return `${p(d.getUTCFullYear(), 4)}${p(d.getUTCMonth() + 1)}${p(d.getUTCDate())}${p(d.getUTCHours())}${p(d.getUTCMinutes())}${p(d.getUTCSeconds())}+0000`;
}

/** Build one segment line; fields[0] is the field after the segment id (so fields[i] is field i+1). */
export function segment(id, fields) {
  let end = fields.length;
  while (end > 0 && (fields[end - 1] === "" || fields[end - 1] == null)) end--;
  return [id, ...fields.slice(0, end).map((f) => f ?? "")].join(SEP.field);
}

/** MSH is special: MSH-1 is the field separator itself and MSH-2 the encoding characters. */
export const msh = (fields) => `MSH|${ENCODING_CHARS}|${fields.map((f) => f ?? "").join("|")}`.replace(/\|+$/, "");

export const join = (segments) => segments.join(SEGMENT_TERMINATOR) + SEGMENT_TERMINATOR;

/** Parse ER7 into segments of fields (MSH-1 is kept at index 1 so field numbers match the spec). */
export function parse(er7) {
  const lines = String(er7).split(/\r\n|\r|\n/).filter(Boolean);
  if (!lines.length || !lines[0].startsWith("MSH")) throw new RangeError("message must start with an MSH segment");
  return lines.map((line) => {
    const f = line.split("|");
    if (f[0] === "MSH") return { id: "MSH", fields: ["MSH", "|", ...f.slice(1)] };
    return { id: f[0], fields: f };
  });
}

export const field = (seg, n) => seg.fields[n] ?? "";

export const mllpFrame = (er7) => Buffer.concat([Buffer.from([MLLP.start]), Buffer.from(er7, "utf8"), Buffer.from([MLLP.end, MLLP.cr])]);
