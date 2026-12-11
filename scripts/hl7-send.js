#!/usr/bin/env node
// Generate a synthetic HL7 v2 message and send it to an MLLP endpoint (your interface engine / system under test).
// Usage: node scripts/hl7-send.js <host> <port> <adt|oru> [key=value ...]
//   e.g. node scripts/hl7-send.js localhost 2575 oru seed=1 condition=hypertension signals=ecg
import { buildAdt, buildOru } from "../formatters/hl7v2/messages.js";
import { sendMllp } from "../formatters/hl7v2/mllp.js";

const [host, port, kind, ...rest] = process.argv.slice(2);
if (!host || !port || !["adt", "oru"].includes(kind)) {
  console.error("usage: node scripts/hl7-send.js <host> <port> <adt|oru> [key=value ...]");
  process.exit(2);
}
const params = Object.fromEntries(rest.map((kv) => kv.split(/=(.*)/s).slice(0, 2)));
const { er7 } = (kind === "adt" ? buildAdt : buildOru)(params);
const ack = await sendMllp(er7, { host, port: Number(port) });
console.log(ack.replace(/\r/g, "\n"));
