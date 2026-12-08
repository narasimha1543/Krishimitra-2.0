import { describe, expect, it } from "vitest";
import { diagnoseDisease, type DiseaseInput } from "./disease";

function baseInput(overrides: Partial<DiseaseInput> = {}): DiseaseInput {
  return {
    transcript: "",
    followUp: { flowering: null, circularSpots: null, recentRain: null },
    ...overrides,
  };
}

describe("diagnoseDisease", () => {
  it("returns no match when there is nothing to go on", () => {
    const result = diagnoseDisease(baseInput());
    expect(result.top).toBeNull();
    expect(result.notes).toContain("dis.note.detail");
  });

  it("matches tomato yellow spots to early blight", () => {
    const result = diagnoseDisease(
      baseInput({ transcript: "My tomato leaves have yellow spots on the lower leaves" }),
    );
    expect(result.top).not.toBeNull();
    expect(result.top!.diseaseId).toBe("early_blight");
    expect(result.top!.matchedSymptoms.length).toBeGreaterThan(0);
  });

  it("matches white powder to powdery mildew", () => {
    const result = diagnoseDisease(baseInput({ transcript: "white powder coating on the leaves" }));
    expect(result.top!.diseaseId).toBe("powdery_mildew");
  });

  it("matches hindi keyword input", () => {
    const result = diagnoseDisease(baseInput({ transcript: "पत्तियों पर पीले धब्बे हैं" }));
    expect(result.top).not.toBeNull();
    expect(result.top!.diseaseId).toBe("early_blight");
  });

  it("uses the crop to sharpen or reject candidates", () => {
    const riceText = "spindle shaped spots and neck rot on the panicle";
    const withRice = diagnoseDisease(baseInput({ transcript: riceText, cropId: "rice" }));
    const withTomato = diagnoseDisease(baseInput({ transcript: riceText, cropId: "tomato" }));
    expect(withRice.top!.diseaseId).toBe("blast");
    expect(withRice.top!.confidence).toBeGreaterThan(withTomato.top!.confidence);
  });

  it("follow-up answers shift confidence in the right direction", () => {
    const text = "yellow spots on leaves";
    const agreeing = diagnoseDisease(
      baseInput({
        transcript: text,
        followUp: { flowering: true, circularSpots: true, recentRain: true },
      }),
    );
    const contradicting = diagnoseDisease(
      baseInput({
        transcript: text,
        followUp: { flowering: false, circularSpots: false, recentRain: false },
      }),
    );
    expect(agreeing.top!.diseaseId).toBe("early_blight");
    expect(agreeing.top!.confidence).toBeGreaterThan(contradicting.top!.confidence);
  });

  it("confidence stays inside sane bounds", () => {
    const result = diagnoseDisease(baseInput({ transcript: "yellow spots" }));
    expect(result.top!.confidence).toBeGreaterThanOrEqual(20);
    expect(result.top!.confidence).toBeLessThanOrEqual(96);
  });

  it("always advises consulting an officer once a match exists", () => {
    const result = diagnoseDisease(baseInput({ transcript: "yellow spots" }));
    expect(result.notes).toContain("dis.note.officer");
  });

  it("provides treatments and prevention for the top match", () => {
    const result = diagnoseDisease(baseInput({ transcript: "leaves are curling and twisted" }));
    expect(result.top!.diseaseId).toBe("leaf_curl_virus");
    expect(result.top!.treatments.length).toBeGreaterThan(0);
    expect(result.top!.prevention.length).toBeGreaterThan(0);
    for (const t of result.top!.treatments) expect(t).toMatch(/^dis\./);
  });
});
