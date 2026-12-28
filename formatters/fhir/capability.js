import { FHIR_VERSION } from "./resources.js";
import { SIGNALS } from "../../engine/signals/registry.js";

export const capabilityStatement = (baseUrl) => ({
  resourceType: "CapabilityStatement", status: "active", date: "2026-01-01", kind: "instance", fhirVersion: FHIR_VERSION,
  format: ["json", "application/fhir+ndjson"],
  software: { name: "Biodata Simulator API", version: "1.0.0" },
  implementation: { description: "Synthetic data only. No real patient information (PHI). Resources are tagged HTEST.", url: baseUrl },
  rest: [{
    mode: "server",
    resource: [{ type: "Patient", interaction: [{ code: "search-type" }],
      searchParam: [{ name: "_count", type: "number" }, { name: "seed", type: "number" }, { name: "age", type: "number" }, { name: "sex", type: "token" }, { name: "condition", type: "token" }] }],
    operation: [{ name: "generate", definition: `${baseUrl}/OperationDefinition/generate` }],
  }],
});

export const generateOperationDefinition = (baseUrl) => ({
  resourceType: "OperationDefinition", id: "generate", url: `${baseUrl}/OperationDefinition/generate`, name: "Generate", status: "active", kind: "operation",
  code: "generate", system: true, type: false, instance: false,
  description: `Generate one synthetic patient as a collection Bundle. Optional signals: ${Object.keys(SIGNALS).join(", ")}.`,
  parameter: [
    ...["seed", "age", "sex", "condition", "severity", "date", "signals", "durationSec", "fs", "heightCm", "bronchodilator", "_format"].map((name) => ({ name, use: "in", min: 0, max: "1", type: "string" })),
    { name: "return", use: "out", min: 1, max: "1", type: "Bundle" },
  ],
});
