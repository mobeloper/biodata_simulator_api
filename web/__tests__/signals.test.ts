import { describe, expect, it } from "vitest";
import { generate, SIGNAL_IDS } from "@/lib/engine";
import { chartFor, getSignalDefs, MANIFEST } from "@/lib/signals";

describe("signal registry smoke test", () => {
  it("uses the same volumes for the time and flow-volume charts", () => {
    const def = MANIFEST.find((d) => d.id === "spirometry")!;
    const { result } = generate(def.id, { condition: "asthma" });
    const chart = chartFor(def, result)!;
    expect(chart.channels[0].y).toEqual(result.volumeL);
    expect(chart.flowVolume?.x).toEqual(result.volumeL);
    expect(chart.flowVolume?.channels[0].y).toEqual(result.flowLps);
    expect(chart.overlays[0].at).toEqual([1]);
  });

  it("the manifest has no entry for a signal the engine does not have", () => {
    for (const d of MANIFEST) expect(SIGNAL_IDS).toContain(d.id);
  });

  // Guards future contributors: adding a signal to the engine must never crash the gallery or the explorer.
  it.each(getSignalDefs().map((d) => [d.id, d] as const))("%s generates and yields a chart model", (_id, def) => {
    const { result } = generate(def.id, def.defaults);
    expect(result.synthetic).toBe(true);
    const model = chartFor(def, result);
    expect(model).not.toBeNull();
    expect(model!.channels.length).toBeGreaterThan(0);
    for (const c of model!.channels) expect(c.y.length).toBe(model!.x.length);
  });

  it("is deterministic for a seed (same data as the API)", () => {
    const a = generate("ecg", { seed: 5, durationSec: 2, fs: 100 });
    const b = generate("ecg", { seed: 5, durationSec: 2, fs: 100 });
    expect(a.result.samples).toEqual(b.result.samples);
  });

  it("derives AFib rhythm from the patient condition", () => {
    const { result } = generate("ecg", { seed: 1, condition: "afib", age: 70, durationSec: 4, fs: 100 });
    expect(result.rhythm).toBe("afib");
  });

  it("overlays mark labelled events in seconds (R peaks)", () => {
    const def = getSignalDefs().find((d) => d.id === "ecg")!;
    const { result } = generate("ecg", { seed: 1, durationSec: 4, fs: 100 });
    const overlay = chartFor(def, result)!.overlays[0];
    expect(overlay.kind).toBe("marker");
    expect(overlay.at!.length).toBeGreaterThan(2);
    expect(Math.max(...overlay.at!)).toBeLessThanOrEqual(4.1);
  });

  it("a signal unknown to the manifest still gets a generic definition", () => {
    const defs = getSignalDefs();
    expect(defs.length).toBe(SIGNAL_IDS.length);
    expect(defs.every((d) => d.title && d.category)).toBe(true);
  });
});
