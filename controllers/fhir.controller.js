import { patientBundle, patientSearchset, toNdjson, operationOutcome } from "../formatters/fhir/bundle.js";
import { capabilityStatement, generateOperationDefinition } from "../formatters/fhir/capability.js";

const FHIR_JSON = "application/fhir+json; charset=utf-8";
const baseUrl = (req) => `${req.protocol}://${req.get("host")}/fhir`;
const send = (res, body, status = 200) => res.status(status).type(FHIR_JSON).send(JSON.stringify(body));
const params = (req) => ({ ...req.query, ...(req.body && typeof req.body === "object" ? req.body : {}) });

const guard = (fn) => (req, res) => {
    try { fn(req, res); } catch (error) { send(res, operationOutcome(error.message), error instanceof RangeError ? 400 : 500); }
};

export const metadata = guard((req, res) => send(res, capabilityStatement(baseUrl(req))));
export const operationDefinition = guard((req, res) => send(res, generateOperationDefinition(baseUrl(req))));

// GET|POST /fhir/$generate?seed=&age=&sex=&condition=&severity=&signals=ecg,cgm&date=&_format=ndjson
export const generate = guard((req, res) => {
    const p = params(req);
    const bundle = patientBundle(p, { baseUrl: baseUrl(req) });
    if (p._format === "ndjson" || (req.get("accept") ?? "").includes("application/fhir+ndjson")) {
        return res.status(200).type("application/fhir+ndjson").send(toNdjson(bundle));
    }
    send(res, bundle);
});

// GET /fhir/Patient?_count=10&seed=1&age=&sex=&condition=
export const searchPatients = guard((req, res) => send(res, patientSearchset(req.query, { baseUrl: baseUrl(req) })));
