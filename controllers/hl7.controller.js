import { buildAdt, buildOru } from "../formatters/hl7v2/messages.js";

const ER7 = "x-application/hl7-v2+er7; charset=utf-8";
const params = (req) => ({ ...req.query, ...(req.body && typeof req.body === "object" ? req.body : {}) });

const handler = (build) => (req, res) => {
    try {
        const p = params(req);
        const { er7, segments } = build(p);
        if (p._format === "json") return res.status(200).json({ version: "2.5.1", segments });
        res.status(200).type(ER7).send(er7);
    } catch (error) {
        res.status(error instanceof RangeError ? 400 : 500).type("text/plain").send(error.message);
    }
};

// GET|POST /hl7/adt?event=A01|A03|A04|A08&seed=&age=&sex=&condition=&severity=&date=&patientClass=I|O|E&_format=json
export const adt = handler(buildAdt);
// GET|POST /hl7/oru?seed=&age=&sex=&condition=&signals=ecg,cgm,...&durationSec=&fs=&_format=json
export const oru = handler(buildOru);
