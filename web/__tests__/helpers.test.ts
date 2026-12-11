import { describe, expect, it } from "vitest";
import { paramsFromSearch, searchFromParams } from "@/lib/url-state";
import { curlFor, mcpCallFor, fhirCurl } from "@/lib/curl";
import { getControlSpecs } from "@/lib/controls";

describe("url-state", () => {
  const defaults = { seed: 1, age: 40, sex: "female" };
  it("merges defaults and coerces numbers", () => {
    expect(paramsFromSearch("?age=70&condition=afib", defaults)).toEqual({ seed: 1, age: 70, sex: "female", condition: "afib" });
  });
  it("writes only non-default values and round-trips", () => {
    const p = { seed: 7, age: 40, sex: "male", condition: "afib" };
    const qs = searchFromParams(p, defaults);
    expect(qs).toBe("?seed=7&sex=male&condition=afib");
    expect(paramsFromSearch(qs, defaults)).toEqual(p);
    expect(searchFromParams(defaults, defaults)).toBe("");
  });
});

describe("curl and MCP snippets", () => {
  it("builds the equivalent REST, FHIR and MCP calls", () => {
    expect(curlFor("ecg", { seed: 1, durationSec: 6 })).toBe('curl "http://localhost:8080/v1/signals/ecg?seed=1&durationSec=6"');
    expect(fhirCurl("ecg", { seed: 1 })).toContain("/fhir/$generate?seed=1&signals=ecg");
    const mcp = JSON.parse(mcpCallFor("ecg", { seed: 1, durationSec: 6, ectopicRate: 0.2 }));
    expect(mcp).toEqual({ name: "generate_signal", arguments: { signal: "ecg", seed: 1, duration_sec: 6, ectopic_rate: 0.2 } });
  });
});

describe("controls come from openapi.json", () => {
  it("returns enums and ranges for engine parameters", () => {
    const specs = getControlSpecs(["rhythm", "durationSec", "state", "nope"]);
    expect(specs.map((s) => s.name)).toEqual(["rhythm", "durationSec", "state"]);
    expect(specs[0].kind).toBe("enum");
    expect(specs[0].options).toContain("afib");
    expect(specs[2].options).toContain("n3");
    expect(specs[1].kind).toBe("number");
  });
});

import { hintFor } from "@/lib/hints";
import { metricItems } from "@/lib/format";

describe("hints", () => {
  it("drops signal prefixes and sentences that repeat the label", () => {
    expect(hintFor("Brain state", "eeg: brain/sleep state.")).toBe("Brain/sleep state");
    expect(hintFor("Noise", "Noise")).toBeUndefined();
    expect(hintFor("Heart rate (bpm)", "Heart rate (bpm). Default comes from the patient.")).toBe("Default comes from the patient");
    expect(hintFor("Lead", "ecg only: single lead (omit for a generic lead).")).toBe("Single lead (omit for a generic lead)");
  });
});

describe("metrics", () => {
  it("labels and flattens nested metrics", () => {
    const items = metricItems({ dominantHz: 10, relativePct: { alpha: 55.5 }, meanMgdl: 100 });
    expect(items.find((i) => i.key === "dominantHz")?.label).toBe("Dominant frequency");
    expect(items.find((i) => i.key === "relativePct.alpha")).toMatchObject({ label: "Alpha power", unit: "%" });
    expect(items.find((i) => i.key === "meanMgdl")).toMatchObject({ label: "Mean", unit: "mg/dL" });
  });
});

import { speedInsightsEnabled } from "@/lib/analytics";

describe("speed insights gate", () => {
  it("loads only on the Vercel production deployment", () => {
    expect(speedInsightsEnabled({ VERCEL_ENV: "production" })).toBe(true);
    expect(speedInsightsEnabled({ VERCEL_ENV: "preview" })).toBe(false);
    expect(speedInsightsEnabled({ VERCEL_ENV: "development" })).toBe(false);
    expect(speedInsightsEnabled({})).toBe(false); // local dev and non-Vercel hosts
  });
  it("can be switched off explicitly", () => {
    expect(speedInsightsEnabled({ VERCEL_ENV: "production", NEXT_PUBLIC_SPEED_INSIGHTS: "off" })).toBe(false);
  });
});
