import { describe, expect, it } from "vitest";
import { normalizeCropId } from "./crop-id";
import { CROPS } from "./crops";

describe("normalizeCropId", () => {
  it("passes through known ids untouched", () => {
    for (const crop of CROPS) {
      expect(normalizeCropId(crop.id)).toBe(crop.id);
    }
  });

  it("maps english display names to ids", () => {
    expect(normalizeCropId("Rice")).toBe("rice");
    expect(normalizeCropId("Red Gram (Tur)")).toBe("redgram");
    expect(normalizeCropId("Green Gram (Moong)")).toBe("greengram");
  });

  it("maps hindi and telugu names", () => {
    expect(normalizeCropId("धान")).toBe("rice");
    expect(normalizeCropId("వరి")).toBe("rice");
    expect(normalizeCropId("कपास")).toBe("cotton");
    expect(normalizeCropId("పత్తి")).toBe("cotton");
  });

  it("maps common aliases and spelling variants", () => {
    expect(normalizeCropId("Paddy")).toBe("rice");
    expect(normalizeCropId("moong")).toBe("greengram");
    expect(normalizeCropId("Sugar Cane")).toBe("sugarcane");
    expect(normalizeCropId("tomatoes")).toBe("tomato");
  });

  it("is case and whitespace insensitive", () => {
    expect(normalizeCropId("  RICE  ")).toBe("rice");
    expect(normalizeCropId("Maize")).toBe("maize");
  });

  it("returns unknown values trimmed rather than losing them", () => {
    expect(normalizeCropId("Unknown Millet")).toBe("Unknown Millet");
    expect(normalizeCropId("")).toBe("");
  });
});
