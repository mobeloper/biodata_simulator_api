import { cohortPatients, cohortSummary, cohortId } from "../engine/cohort.js";
import { cohortParams } from "../formatters/export/tables.js";
import { parseSignals, bundleOf, patientResources } from "../formatters/fhir/bundle.js";
import { toNdjson } from "../formatters/fhir/bundle.js";
import { buildAdt, buildOru, buildBatch } from "../formatters/hl7v2/messages.js";

const OUTPUTS = ["json", "fhir", "fhir-ndjson", "hl7"];
// Inline response caps (patients). Larger cohorts: use /v1/export/* (streaming CSV/NDJSON/JSONL/Parquet).
const CAP = { json: 1000, fhir: 500, "fhir-ndjson": 5000, hl7: 2000 };
const CAP_WITH_SIGNALS = { fhir: 25, "fhir-ndjson": 100, hl7: 25 };
const FHIR_JSON = "application/fhir+json; charset=utf-8";
const ER7 = "x-application/hl7-v2+er7; charset=utf-8";
const DEFAULT_ANCHOR = "2026-01-01T00:00:00Z";
const params = (req) => ({ ...req.query, ...(req.body && typeof req.body === "object" ? req.body : {}) });

export function buildCohort(p, baseUrl = "http://localhost:8080/fhir") {
    const output = String(p.output ?? "json").toLowerCase();
    if (!OUTPUTS.includes(output)) throw new RangeError(`output must be one of ${OUTPUTS.join("|")}`);
    const signals = parseSignals(p.signals);
    const cp = cohortParams({ n: 10, ...p }, signals);
    if (signals.length && output === "json") throw new RangeError("signals are available with output=fhir|fhir-ndjson|hl7 (message=oru); for signal tables use /v1/export/signals/{name}");
    const message = String(p.message ?? "adt").toLowerCase();
    if (output === "hl7" && !["adt", "oru"].includes(message)) throw new RangeError("message must be adt|oru");
    if (output === "hl7" && message === "adt" && signals.length) throw new RangeError("signals need message=oru");
    const cap = signals.length ? CAP_WITH_SIGNALS[output] : CAP[output];
    if (cp.n > cap) {
        throw new RangeError(`n=${cp.n} exceeds the inline limit of ${cap} for output=${output}${signals.length ? " with signals" : ""}; use /v1/export/patients or /v1/export/signals/{name} for larger cohorts`);
    }
    const anchor = p.date ?? DEFAULT_ANCHOR;
    if (Number.isNaN(Date.parse(anchor))) throw new RangeError("date must be an ISO 8601 date-time");
    const patients = [...cohortPatients(cp)];
    const id = cohortId(cp);

    if (output === "json") {
        return { type: "application/json", body: { id, synthetic: true, params: cp, summary: cohortSummary(patients), patients } };
    }
    if (output === "hl7") {
        const build = message === "adt" ? buildAdt : buildOru;
        const msgs = patients.map((patient) => build({ ...p, patient, seed: patient.seed, date: anchor }).er7);
        return { type: ER7, body: buildBatch(msgs, { anchor, name: id }) };
    }
    const resources = patients.flatMap((patient) => patientResources(patient, p, anchor, signals));
    const bundle = bundleOf(resources, anchor, baseUrl);
    bundle.id = id;
    return output === "fhir" ? { type: FHIR_JSON, body: bundle } : { type: "application/fhir+ndjson", body: toNdjson(bundle) };
}

// POST|GET /v1/cohorts  { n, seed, ageMin, ageMax, femalePct, mix, severity, output: json|fhir|fhir-ndjson|hl7, message: adt|oru, signals, date }
export const cohorts = (req, res) => {
    try {
        const { type, body } = buildCohort(params(req), `${req.protocol}://${req.get("host")}/fhir`);
        res.status(200).type(type).set("X-Synthetic-Data", "true").send(typeof body === "string" ? body : JSON.stringify(body));
    } catch (error) {
        res.status(error instanceof RangeError ? 400 : 500).json({ message: error.message });
    }
};
