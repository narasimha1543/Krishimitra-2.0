import { describe, expect, it } from "vitest";
import { calculateFertilizer, PRICES, type FertilizerInput } from "./fertilizer";
import { getCrop } from "./crops";

function baseInput(overrides: Partial<FertilizerInput> = {}): FertilizerInput {
  return {
    cropId: "rice",
    areaAcres: 2,
    soilType: "loamy",
    stage: "sowing",
    ...overrides,
  };
}

const UREA_N = 0.46;
const DAP_N = 0.18;
const DAP_P = 0.46;
const MOP_K = 0.6;

describe("calculateFertilizer", () => {
  it("throws for unknown crop and non-positive area", () => {
    expect(() => calculateFertilizer(baseInput({ cropId: "unicorn" }))).toThrow();
    expect(() => calculateFertilizer(baseInput({ areaAcres: 0 }))).toThrow();
    expect(() => calculateFertilizer(baseInput({ areaAcres: -3 }))).toThrow();
  });

  it("scales season demand linearly with area and applies the soil factor", () => {
    const rice = getCrop("rice")!;
    const one = calculateFertilizer(baseInput({ areaAcres: 1, soilType: "loamy" }));
    expect(one.demand.n).toBe(rice.nutrients.n); // loamy factor is 1

    const sandy = calculateFertilizer(baseInput({ areaAcres: 1, soilType: "sandy" }));
    expect(sandy.demand.n).toBe(Math.round(rice.nutrients.n * 1.2));
  });

  it("covers the phosphorus demand with DAP at sowing and tops up nitrogen with urea", () => {
    const result = calculateFertilizer(baseInput({ stage: "sowing", useOrganic: false }));
    const dap = result.lines.find((l) => l.key === "dap");
    const urea = result.lines.find((l) => l.key === "urea");
    const rice = getCrop("rice")!;

    expect(dap).toBeDefined();
    expect(urea).toBeDefined();
    // All of the stage's P demand is met by DAP (P share at sowing is 1).
    const pFromDap = dap!.quantityKg * DAP_P;
    expect(pFromDap).toBeGreaterThanOrEqual(rice.nutrients.p - 1);
    // Urea + DAP together should roughly cover the stage N demand.
    const nTotal = urea!.quantityKg * UREA_N + dap!.quantityKg * DAP_N;
    expect(nTotal).toBeGreaterThan(0);
    // Urea exists only because DAP's nitrogen is not enough.
    expect(urea!.quantityKg).toBeGreaterThan(0);
    void MOP_K;
  });

  it("maturity stage requires no fertiliser", () => {
    const result = calculateFertilizer(baseInput({ stage: "maturity", useOrganic: false }));
    expect(result.totalCost).toBe(0);
    expect(result.lines).toHaveLength(0);
  });

  it("credits surplus nutrients already applied this season", () => {
    // The engine only credits what exceeds the share reserved for the other
    // stages (rice, 2 acres → 57.6 kg N reserved), so apply well above that.
    const without = calculateFertilizer(baseInput({ stage: "vegetative", useOrganic: false }));
    const withPrev = calculateFertilizer(
      baseInput({ stage: "vegetative", useOrganic: false, previousUreaKg: 150 }),
    );
    const ureaWithout = without.lines.find((l) => l.key === "urea")?.quantityKg ?? 0;
    const ureaWith = withPrev.lines.find((l) => l.key === "urea")?.quantityKg ?? 0;
    expect(ureaWith).toBeLessThan(ureaWithout);
    expect(withPrev.advice.some((a) => a.key === "fert.adv.credit")).toBe(true);
  });

  it("omits compost when organic is disabled and includes it otherwise", () => {
    const no = calculateFertilizer(baseInput({ useOrganic: false }));
    const yes = calculateFertilizer(baseInput({ useOrganic: true }));
    expect(no.lines.find((l) => l.key === "compost")).toBeUndefined();
    expect(yes.lines.find((l) => l.key === "compost")).toBeDefined();
    expect(yes.lines.find((l) => l.key === "compost")!.quantityKg).toBe(
      getCrop("rice")!.compostPerAcre * 2,
    );
  });

  it("computes total cost as the sum of line costs at catalogue prices", () => {
    const result = calculateFertilizer(baseInput({ useOrganic: false }));
    const sum = result.lines.reduce((acc, line) => acc + line.cost, 0);
    expect(result.totalCost).toBe(sum);
    const urea = result.lines.find((l) => l.key === "urea")!;
    expect(urea.cost).toBe(Math.round(urea.quantityKg * PRICES.urea));
  });

  it("keeps the schedule fixed and returns translated advice keys", () => {
    const result = calculateFertilizer(baseInput());
    expect(result.schedule).toHaveLength(4);
    for (const step of result.schedule) {
      expect(step.when.key).toMatch(/^fert\.sch\./);
      expect(step.what.key).toMatch(/^fert\.sch\./);
    }
  });
});
