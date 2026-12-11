#!/usr/bin/env node
// Writes the generated OpenAPI document to openapi.json (for static consumers / API clients / CI).
import fs from "node:fs";
import { buildSpec } from "../openapi/spec.js";

const { version } = JSON.parse(fs.readFileSync(new URL("../package.json", import.meta.url), "utf8"));
const out = new URL("../openapi.json", import.meta.url);
fs.writeFileSync(out, JSON.stringify(buildSpec({ version }), null, 2) + "\n");
console.log(`wrote ${out.pathname}`);
