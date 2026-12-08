import { describe, expect, it } from "vitest";
import { summarizeReport } from "./report-summary";

describe("summarizeReport", () => {
  it("summarizes a rotation report", () => {
    const summary = summarizeReport("rotation", {
      top: { match: 82, estimatedProfit: 55300, durationDays: 110 },
    });
    expect(summary.headline).toEqual([
      { label: "confidence", value: "82%" },
      { label: "estimatedProfit", value: "₹55,300" },
      { label: "duration", value: "{110}" },
    ]);
  });

  it("summarizes a fertilizer report with product lines", () => {
    const summary = summarizeReport("fertilizer", {
      totalCost: 4200,
      areaAcres: 2,
      demand: { n: 96, p: 48, k: 32 },
      lines: [
        { key: "urea", quantityKg: 90, cost: 585 },
        { key: "dap", quantityKg: 40, cost: 1080 },
        { key: "junk" },
      ],
    });
    expect(summary.headline[0]).toEqual({ label: "totalCost", value: "₹4,200" });
    expect(summary.lines).toHaveLength(2);
    expect(summary.lines![0]).toEqual({ label: "urea", value: "90 kg · ₹585" });
  });

  it("summarizes a disease report", () => {
    const summary = summarizeReport("disease", {
      top: { name: "Early Blight", confidence: 74 },
    });
    expect(summary.headline).toEqual([
      { label: "possibleDisease", value: "Early Blight" },
      { label: "confidence", value: "74%" },
    ]);
  });

  it("tolerates junk and missing data", () => {
    expect(summarizeReport("rotation", null).headline).toEqual([]);
    expect(summarizeReport("rotation", "junk").headline).toEqual([]);
    expect(summarizeReport("calendar", { anything: true }).headline).toEqual([]);
    expect(summarizeReport("fertilizer", { lines: "not-an-array" }).lines).toEqual([]);
  });
});
