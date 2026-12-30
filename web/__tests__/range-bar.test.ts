import { describe, expect, it } from "vitest";
import { getPatient, normalRange } from "@/lib/engine";
import { rangeBarLayout } from "@/lib/range-bar";

describe("rangeBarLayout", () => {
  it("centers the normal band at 25%–75% and places in-range values proportionally", () => {
    const mid = rangeBarLayout(75, 57, 93);
    expect(mid.axisMin).toBe(39);
    expect(mid.axisMax).toBe(111);
    expect(mid.bandStartPct).toBe(25);
    expect(mid.bandEndPct).toBe(75);
    expect(mid.bandWidthPct).toBe(50);
    expect(mid.markerPct).toBe(50);
    expect(mid.status).toBe("normal");
    expect(mid.clamped).toBeNull();

    // Inclusive boundary values are still normal
    expect(rangeBarLayout(57, 57, 93)).toMatchObject({ markerPct: 25, status: "normal", clamped: null });
    expect(rangeBarLayout(93, 57, 93)).toMatchObject({ markerPct: 75, status: "normal", clamped: null });
  });

  it("positions mildly out-of-range values inside the low and high zones", () => {
    const low = rangeBarLayout(48, 57, 93);
    expect(low.markerPct).toBeCloseTo(12.5);
    expect(low.status).toBe("low");
    expect(low.clamped).toBeNull();

    const high = rangeBarLayout(102, 57, 93);
    expect(high.markerPct).toBeCloseTo(87.5);
    expect(high.status).toBe("high");
    expect(high.clamped).toBeNull();
  });

  it("clamps values outside the axis bounds to 0% and 100%", () => {
    const farLow = rangeBarLayout(10, 57, 93);
    expect(farLow.markerPct).toBe(0);
    expect(farLow.status).toBe("low");
    expect(farLow.clamped).toBe("low");

    const farHigh = rangeBarLayout(200, 57, 93);
    expect(farHigh.markerPct).toBe(100);
    expect(farHigh.status).toBe("high");
    expect(farHigh.clamped).toBe("high");

    // Exact axis edges are not flagged as clamped
    expect(rangeBarLayout(39, 57, 93)).toMatchObject({ markerPct: 0, status: "low", clamped: null });
    expect(rangeBarLayout(111, 57, 93)).toMatchObject({ markerPct: 100, status: "high", clamped: null });
  });

  it("respects custom axis bounds and clamps against them", () => {
    const custom = rangeBarLayout(65, 95, 100, { min: 70, max: 100 });
    expect(custom.markerPct).toBe(0);
    expect(custom.status).toBe("low");
    expect(custom.clamped).toBe("low");
    expect(custom.bandStartPct).toBeCloseTo((25 / 30) * 100);
    expect(custom.bandEndPct).toBe(100);
  });

  it("handles degenerate zero-width or reversed ranges safely", () => {
    const zero = rangeBarLayout(50, 50, 50);
    expect(Number.isFinite(zero.markerPct)).toBe(true);
    expect(zero.bandWidthPct).toBe(0);
    expect(zero.markerPct).toBe(50);
    expect(zero.status).toBe("normal");

    const reversed = rangeBarLayout(75, 93, 57);
    expect(reversed.bandStartPct).toBe(25);
    expect(reversed.bandEndPct).toBe(75);
    expect(reversed.markerPct).toBe(50);
  });

  it("produces valid bounded positions for all vitals from normalRange()", () => {
    for (const condition of ["healthy", "sepsis", "type2_diabetes"] as const) {
      const patient = getPatient({ seed: 1, age: 40, sex: "female", condition, severity: "severe" });
      for (const [name, vital] of Object.entries(patient.vitals)) {
        const range = normalRange(name, patient.demographics);
        expect(range).not.toBeNull();
        const layout = rangeBarLayout(vital.value, range!.low, range!.high);
        expect(layout.bandStartPct).toBeGreaterThanOrEqual(0);
        expect(layout.bandEndPct).toBeLessThanOrEqual(100);
        expect(layout.markerPct).toBeGreaterThanOrEqual(0);
        expect(layout.markerPct).toBeLessThanOrEqual(100);
      }
    }
  });
});
