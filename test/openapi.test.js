import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { Validator } from "@seriousme/openapi-schema-validator";
import { buildSpec } from "../openapi/spec.js";
import mountRoutes from "../routes/api.routes.js";
import { conditions } from "../engine/conditions.js";
import { SIGNALS } from "../engine/signals/registry.js";
import { openapiJson, docsPage } from "../controllers/docs.controller.js";

const spec = buildSpec({ version: "9.9.9" });

test("spec is valid OpenAPI 3.1 and JSON-serializable", async () => {
  const r = await new Validator().validate(JSON.parse(JSON.stringify(spec)));
  assert.equal(r.valid, true, JSON.stringify(r.errors));
  assert.equal(spec.openapi, "3.1.0"); assert.equal(spec.info.version, "9.9.9");
});

test("enums are generated from the engine (cannot drift)", () => {
  const cond = spec.components.parameters.condition.schema.enum;
  assert.deepEqual(cond, Object.keys(conditions));
  const sig = spec.paths["/v1/signals/{signal}"].get.parameters[0].schema.enum;
  assert.deepEqual(sig, Object.keys(SIGNALS));
  assert.ok(spec.paths["/v1/signals/{signal}"].get.parameters.some((p) => p.name === "rhythm" && p.schema.enum.includes("vtach")));
});

// Routes registered on the real router, normalized to "METHOD /path"
function registeredRoutes() {
  const app = express();
  mountRoutes(app);
  const out = new Set();
  const walk = (stack) => stack.forEach((l) => {
    if (l.route) Object.keys(l.route.methods).forEach((m) => out.add(`${m.toUpperCase()} ${String(l.route.path).replace(/\\\$/g, "$")}`));
    else if (l.name === "router" && l.handle.stack) walk(l.handle.stack);
  });
  walk(app._router.stack);
  return out;
}

const documented = () => {
  const out = new Set();
  for (const [path, item] of Object.entries(spec.paths)) {
    for (const method of Object.keys(item)) {
      const m = method.toUpperCase();
      if (path === "/v1/signals/{signal}") Object.keys(SIGNALS).forEach((s) => out.add(`${m} /v1/signals/${s}`));
      else out.add(`${m} ${path.replace(/\{(\w+)\}/g, ":$1")}`);
    }
  }
  return out;
};

// Intentionally undocumented: Metriport auth/webhook plumbing, and the docs UI itself
const INTERNAL = new Set(["GET /auth/login/v1", "GET /auth/userInfo/v1", "POST /health/metriport/v1", "GET /docs", "GET /openapi.json"]);

test("every registered route is documented, and every documented path exists", () => {
  const routes = registeredRoutes(), docs = documented();
  const undocumented = [...routes].filter((r) => !docs.has(r) && !INTERNAL.has(r));
  const phantom = [...docs].filter((d) => !routes.has(d));
  assert.deepEqual(undocumented, [], `routes missing from the OpenAPI spec: ${undocumented}`);
  assert.deepEqual(phantom, [], `documented but not implemented: ${phantom}`);
  assert.ok(routes.size > 25);
});

test("/openapi.json and /docs handlers", () => {
  let json; openapiJson({}, { json(b) { json = b; } });
  assert.equal(json.openapi, "3.1.0"); assert.match(json.info.version, /^\d+\.\d+\.\d+/);
  let html; docsPage({}, { type() { return this; }, send(b) { html = b; } });
  assert.ok(html.includes("/openapi.json") && html.includes("/docs/assets/swagger-ui-bundle.js"));
  assert.ok(!/https?:\/\//.test(html.replace(/<!doctype[^>]*>/i, "")), "docs page must not load anything from a CDN");
});
