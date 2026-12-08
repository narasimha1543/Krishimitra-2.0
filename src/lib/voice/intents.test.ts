import { describe, expect, it } from "vitest";
import {
  detectIntent,
  matchCropId,
  matchSoilType,
  matchStage,
  matchWaterLevel,
  parseNumber,
} from "./intents";

describe("matchCropId", () => {
  it("matches English names and aliases", () => {
    expect(matchCropId("I grew rice last season")).toBe("rice");
    expect(matchCropId("how much urea for groundnut")).toBe("groundnut");
    expect(matchCropId("paddy field advice")).toBe("rice");
  });

  it("matches Hindi and Telugu names", () => {
    expect(matchCropId("मुझे पिछले सीजन में धान मिला था")).toBe("rice");
    expect(matchCropId("వరి పంట గురించి చెప్పండి")).toBe("rice");
    expect(matchCropId("మిర్చి ఎరువు")).toBe("chilli");
  });

  it("returns null for unrelated speech", () => {
    expect(matchCropId("hello there")).toBeNull();
    expect(matchCropId("")).toBeNull();
  });
});

describe("matchWaterLevel", () => {
  it("matches all three levels in three languages", () => {
    expect(matchWaterLevel("very little water")).toBe("low");
    expect(matchWaterLevel("पानी कम है")).toBe("low");
    expect(matchWaterLevel("good water")).toBe("medium");
    expect(matchWaterLevel("చాలా నీరు ఉంది")).toBe("high");
    expect(matchWaterLevel("plenty of water")).toBe("high");
  });

  it("returns null when unclear", () => {
    expect(matchWaterLevel("blue water")).toBeNull();
  });
});

describe("matchSoilType", () => {
  it("matches soil words in three languages", () => {
    expect(matchSoilType("my soil is black soil")).toBe("black");
    expect(matchSoilType("काली मिट्टी")).toBe("black");
    expect(matchSoilType("ఎర్ర నేల")).toBe("red");
    expect(matchSoilType("sandy loam")).toBe("sandy");
  });
});

describe("matchStage", () => {
  it("matches growth stages", () => {
    expect(matchStage("crop is flowering now")).toBe("flowering");
    expect(matchStage("फसल में फूल आए हैं")).toBe("flowering");
    expect(matchStage("పూత దశలో ఉంది")).toBe("flowering");
    expect(matchStage("ready to harvest")).toBe("maturity");
  });
});

describe("parseNumber", () => {
  it("parses digits", () => {
    expect(parseNumber("2.5 acres")).toBe(2.5);
    expect(parseNumber("10 ఎకరాలు")).toBe(10);
  });

  it("parses non-latin digits", () => {
    expect(parseNumber("२ एकड़")).toBe(2);
    expect(parseNumber("౨.౫ ఎకరాలు")).toBe(2.5);
  });

  it("parses number words", () => {
    expect(parseNumber("two acres")).toBe(2);
    expect(parseNumber("दो एकड़")).toBe(2);
    expect(parseNumber("రెండు ఎకరాలు")).toBe(2);
    expect(parseNumber("twenty acres")).toBe(20);
  });

  it("returns null without a number", () => {
    expect(parseNumber("my farm")).toBeNull();
  });
});

describe("detectIntent", () => {
  it("detects the four intents", () => {
    expect(detectIntent("Which crop should I grow?")).toBe("rotation");
    expect(detectIntent("how much fertilizer for 2 acres")).toBe("fertilizer");
    expect(detectIntent("నా పంట ఆకులు పసుపుగా మారుతున్నాయి")).toBe("disease");
    expect(detectIntent("आज बारिश होगी क्या")).toBe("weather");
  });

  it("prioritises disease symptoms over generic crop words", () => {
    expect(detectIntent("my rice leaves have yellow spots")).toBe("disease");
  });

  it("returns null for unrelated speech", () => {
    expect(detectIntent("hello")).toBeNull();
  });
});
