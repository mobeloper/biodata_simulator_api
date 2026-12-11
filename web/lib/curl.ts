import type { Params } from "./engine";

export const API_BASE = "http://localhost:8080";

/** The REST call that returns exactly what this page shows (run the API with `npm start`). */
export function curlFor(signal: string, params: Params): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") sp.set(k, String(v));
  return `curl "${API_BASE}/v1/signals/${signal}?${sp.toString()}"`;
}

const SNAKE: Record<string, string> = {
  durationSec: "duration_sec", ectopicRate: "ectopic_rate", apneaIndex: "apnea_index", dropoutRate: "dropout_rate",
  intervalMin: "interval_min", activityLevel: "activity_level", cgmCondition: "cgm_condition",
};

/** The equivalent MCP tool call for AI agents (generate_signal uses snake_case arguments). */
export function mcpCallFor(signal: string, params: Params): string {
  const args: Record<string, string | number> = { signal };
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") args[SNAKE[k] ?? k] = v;
  return JSON.stringify({ name: "generate_signal", arguments: args }, null, 2);
}

export function fhirCurl(signal: string, params: Params): string {
  const sp = new URLSearchParams();
  for (const [k, v] of Object.entries(params)) if (v !== undefined && v !== "") sp.set(k, String(v));
  sp.set("signals", signal);
  return `curl "${API_BASE}/fhir/$generate?${sp.toString()}"`;
}
