import { describe, expect, it } from "vitest";
import { recommendRotation, type RotationInput } from "./rotation";
import { CROPS, getCrop } from "./crops";

function baseInput(overrides: Partial<RotationInput> = {}): RotationInput {
  return {
    currentCrop: "rice",
    previousCrop: "rice",
    soilType: "loamy",
    season: "kharif",
    water: "high",
    areaAcres: 2,
    ...overrides,
  };
}

describe("recommendRotation", () => {
  it("returns a top suggestion plus three alternatives", () => {
    const result = recommendRotation(baseInput());
    expect(result.top).toBeDefined();
    expect(result.alternatives).toHaveLength(3);
  });

  it("never recommends the same crop the farmer just harvested", () => {
    // Run every crop as the current crop across all seasons; the top pick must
    // never be the current crop itself.
    for (const current of CROPS) {
      for (const season of ["kharif", "rabi", "summer"] as const) {
        const result = recommendRotation(baseInput({ currentCrop: current.id, season }));
        expect(result.top.cropId).not.toBe(current.id);
      }
    }
  });

  it("rewards legumes on depleted soil with a nitrogen reason", () => {
    // Two heavy feeders in a row deplete nitrogen (maize n=40, rice n=48).
    const result = recommendRotation(baseInput({ currentCrop: "maize", previousCrop: "rice" }));
    const top = result.top;
    const fixers = CROPS.filter((c) => c.nitrogenFixing).map((c) => c.id);
    // With depleted soil the winner should lean towards a fixer, or at minimum
    // the depleted-soil note must be shown.
    expect(result.soilNote.key).toBe("rot.soilDepleted");
    const legumeInTop4 = [top, ...result.alternatives].some((s) => fixers.includes(s.cropId));
    expect(legumeInTop4).toBe(true);
  });

  it("penalises crops that need more water than the farm has", () => {
    const dry = recommendRotation(baseInput({ water: "low" }));
    const top = dry.top;
    const crop = getCrop(top.cropId);
    expect(crop).toBeDefined();
    // A low-water farm should not get a high-water crop as the top pick.
    expect(crop?.water).not.toBe("high");
  });

  it("penalises season mismatch heavily", () => {
    const rabiOnly = recommendRotation(baseInput({ season: "rabi" }));
    const top = getCrop(rabiOnly.top.cropId);
    expect(top?.seasons).toContain("rabi");
  });

  it("scales economics with area", () => {
    const small = recommendRotation(baseInput({ areaAcres: 1 }));
    const big = recommendRotation(baseInput({ areaAcres: 4 }));
    expect(big.top.estimatedProfit).toBeCloseTo(small.top.estimatedProfit * 4, 0);
    expect(big.top.estimatedRevenue).toBeCloseTo(small.top.estimatedRevenue * 4, 0);
  });

  it("produces a bounded match percentage and translated reasons", () => {
    const result = recommendRotation(baseInput());
    expect(result.top.match).toBeGreaterThanOrEqual(5);
    expect(result.top.match).toBeLessThanOrEqual(99);
    expect(result.top.reasons.length).toBeGreaterThan(0);
    for (const reason of result.top.reasons) {
      expect(reason.key).toMatch(/^rot\./);
    }
  });
});
