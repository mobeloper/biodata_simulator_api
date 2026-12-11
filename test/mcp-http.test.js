import test from "node:test";
import assert from "node:assert/strict";
import express from "express";
import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp.js";
import { mountMcpHttp } from "../mcp/http.js";

async function start(opts) {
  const app = express(); app.use(express.json()); mountMcpHttp(app, opts);
  const server = await new Promise((r) => { const s = app.listen(0, "127.0.0.1", () => r(s)); });
  return { url: `http://127.0.0.1:${server.address().port}/mcp`, close: () => new Promise((r) => server.close(r)) };
}

test("remote MCP over Streamable HTTP: tools work, file export is not offered", async () => {
  const { url, close } = await start({});
  const client = new Client({ name: "t", version: "0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(url)));
  const names = (await client.listTools()).tools.map((t) => t.name);
  assert.ok(names.includes("generate_patient") && !names.includes("export_dataset_file"));
  const r = await client.callTool({ name: "generate_patient", arguments: { seed: 1, age: 40, condition: "hypertension" } });
  assert.equal(JSON.parse(r.content[0].text).conditions[0].code, "hypertension");
  await client.close(); await close();
});

test("bearer token: 401 without it, works with it; GET is 405", async () => {
  const { url, close } = await start({ token: "s3cret" });
  const noAuth = await fetch(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream" }, body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list" }) });
  assert.equal(noAuth.status, 401);
  const wrong = await fetch(url, { method: "POST", headers: { authorization: "Bearer nope", "content-type": "application/json" }, body: "{}" });
  assert.equal(wrong.status, 401);
  const client = new Client({ name: "t", version: "0" });
  await client.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers: { Authorization: "Bearer s3cret" } } }));
  assert.ok((await client.listTools()).tools.length >= 6);
  assert.equal((await fetch(url)).status, 405);
  await client.close(); await close();
});
