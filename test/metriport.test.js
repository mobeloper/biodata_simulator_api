import test from "node:test";
import assert from "node:assert/strict";
import { getMetriportClient, METRIPORT_DISABLED } from "../controllers/metriport.client.js";
import { getActivity, getSleep, authLogin, authUserInfo } from "../controllers/health.controller.js";

const missing = () => Promise.reject(new Error("Cannot find package"));

test("no key, placeholder key, or missing SDK => no client", async () => {
  assert.equal(await getMetriportClient({ env: {} }), null);
  assert.equal(await getMetriportClient({ env: { METRIPORT_API_KEY: "your-metriport-api-key-here" } }), null);
  assert.equal(await getMetriportClient({ env: { METRIPORT_API_KEY: "real" }, importer: missing }), null);
});

test("builds a client from whichever SDK shape is installed (new and legacy), passing key and URL", async () => {
  const seen = [];
  const newSdk = { MetriportDevicesApi: class { constructor(...a) { seen.push(["new", ...a]); } } };
  const legacy = { Metriport: class { constructor(...a) { seen.push(["legacy", ...a]); } } };
  await getMetriportClient({ env: { METRIPORT_API_KEY: "k", METRIPORT_API_URL: "https://x" }, importer: async (n) => (n === "@metriport/api-sdk" ? newSdk : missing()) });
  await getMetriportClient({ env: { METRIPORT_API_KEY: "k" }, importer: async (n) => (n === "@metriport/api" ? legacy : missing()) });
  assert.deepEqual(seen, [["new", "k", { baseAddress: "https://x" }], ["legacy", "k", "https://api.sandbox.metriport.com"]]);
});

test("proxy routes answer 503 with install instructions when disabled", async () => {
  const before = process.env.METRIPORT_API_KEY; delete process.env.METRIPORT_API_KEY;
  try {
    for (const h of [getActivity, getSleep, authLogin, authUserInfo]) {
      let out; const res = { status(c) { out = { code: c }; return this; }, send(b) { out.body = b; return this; } };
      await h({ query: { uid: "u" } }, res);
      assert.equal(out.code, 503); assert.equal(out.body.message, METRIPORT_DISABLED);
    }
  } finally { if (before !== undefined) process.env.METRIPORT_API_KEY = before; }
  assert.match(METRIPORT_DISABLED, /npm install @metriport\/api-sdk/);
});
