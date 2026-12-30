import spec from "@spec";

/**
 * Control specs (enum values, ranges, descriptions) are READ FROM openapi.json, which is generated from the
 * engine and kept current by CI. The UI therefore never duplicates a range or an enum.
 * IMPORTANT: import this only from server components (pages); it pulls the whole spec. Pass the result to
 * client components as props.
 */
export interface ControlSpec {
  name: string;
  label: string;
  description: string;
  kind: "enum" | "number" | "text";
  options?: string[];
  min?: number;
  max?: number;
  step?: number;
  integer?: boolean;
}

type OpenApiParam = { name?: string; description?: string; schema?: Record<string, unknown>; $ref?: string };
const s = spec as unknown as {
  paths: Record<string, { get?: { parameters?: OpenApiParam[] } }>;
  components: { parameters: Record<string, OpenApiParam> };
};

const LABELS: Record<string, string> = {
  hr: "Heart rate (bpm)", rhythm: "Rhythm", durationSec: "Duration (s)", fs: "Sampling rate (Hz)", noise: "Noise", ectopicRate: "Ectopic beat rate",
  lead: "Lead", sbp: "Systolic (mmHg)", dbp: "Diastolic (mmHg)", rr: "Breaths per minute", apneaIndex: "Apnea events per hour", baseline: "Baseline SpO2 (%)",
  dropoutRate: "Dropout rate", activity: "Activity", state: "Brain state", days: "Days", intervalMin: "Reading interval (min)", activityLevel: "Activity level",
  cgmCondition: "Glucose profile", heightCm: "Height (cm)", bronchodilator: "Bronchodilator phase",
};

function resolve(p: OpenApiParam): OpenApiParam {
  if (!p.$ref) return p;
  const key = p.$ref.split("/").pop() as string;
  return s.components.parameters[key] ?? p;
}

function toSpec(p: OpenApiParam): ControlSpec | null {
  if (!p.name) return null;
  const schema = (p.schema ?? {}) as { type?: string; enum?: string[]; minimum?: number; maximum?: number; exclusiveMinimum?: number };
  const description = (p.description ?? "").trim();
  const label = LABELS[p.name] ?? p.name;
  if (Array.isArray(schema.enum)) return { name: p.name, label, description, kind: "enum", options: schema.enum.map(String) };
  if (schema.type === "number" || schema.type === "integer") {
    const min = schema.minimum ?? schema.exclusiveMinimum;
    const max = schema.maximum;
    const integer = schema.type === "integer";
    const span = min !== undefined && max !== undefined ? max - min : undefined;
    const step = integer ? 1 : span === undefined ? 1 : span <= 1 ? 0.01 : span <= 10 ? 0.1 : 1;
    return { name: p.name, label, description, kind: "number", min, max, step, integer };
  }
  return { name: p.name, label, description, kind: "text" };
}

/** Specs for the given engine parameter names, in that order. Unknown names are skipped. */
export function getControlSpecs(names: string[]): ControlSpec[] {
  const all = new Map<string, ControlSpec>();
  for (const raw of s.paths["/v1/signals/{signal}"]?.get?.parameters ?? []) {
    const sp = toSpec(resolve(raw));
    if (sp) all.set(sp.name, sp);
  }
  return names.flatMap((n) => (all.has(n) ? [all.get(n) as ControlSpec] : []));
}
