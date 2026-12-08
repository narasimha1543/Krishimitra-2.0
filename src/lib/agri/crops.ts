/**
 * Agronomic knowledge base for KrishiMitra AI.
 *
 * All numbers are per-acre planning figures for Indian smallholder farming
 * (Telangana / Andhra baseline). They are intentionally conservative and are
 * used by the rule-based advisory engines in this folder.
 */
import { optionEmoji } from "./emoji";

export type SoilType = "black" | "red" | "sandy" | "loamy" | "clay" | "alluvial";
export type Season = "kharif" | "rabi" | "summer";
export type WaterAvailability = "low" | "medium" | "high";
export type GrowthStage = "sowing" | "vegetative" | "flowering" | "fruiting" | "maturity";

export interface CropProfile {
  /** Stable machine id, also used as translation key. */
  id: string;
  /** English display name. */
  name: string;
  /** Local names shown alongside the English name. */
  hi: string;
  te: string;
  /** Botanical family — used to avoid repeating the same family back-to-back. */
  family: string;
  /** Legumes fix atmospheric nitrogen and enrich the soil for the next crop. */
  nitrogenFixing: boolean;
  seasons: Season[];
  soils: SoilType[];
  water: WaterAvailability;
  /** Nutrient demand in kg of nutrient per acre. */
  nutrients: { n: number; p: number; k: number };
  /** Typical yield in quintals per acre. */
  yieldQuintalsPerAcre: number;
  /** Farm-gate price in rupees per quintal. */
  pricePerQuintal: number;
  /** Non-fertilizer cultivation cost in rupees per acre. */
  cultivationCostPerAcre: number;
  /** Crop duration in days from sowing to harvest. */
  durationDays: number;
  /** Organic compost recommendation in kg per acre. */
  compostPerAcre: number;
}

export const CROPS: CropProfile[] = [
  {
    id: "rice",
    name: "Rice",
    hi: "धान",
    te: "వరి",
    family: "poaceae",
    nitrogenFixing: false,
    seasons: ["kharif", "rabi"],
    soils: ["clay", "alluvial", "loamy", "black"],
    water: "high",
    nutrients: { n: 48, p: 24, k: 16 },
    yieldQuintalsPerAcre: 25,
    pricePerQuintal: 2300,
    cultivationCostPerAcre: 22000,
    durationDays: 125,
    compostPerAcre: 500,
  },
  {
    id: "maize",
    name: "Maize",
    hi: "मक्का",
    te: "మొక్కజొన్న",
    family: "poaceae",
    nitrogenFixing: false,
    seasons: ["kharif", "rabi"],
    soils: ["loamy", "red", "alluvial", "black"],
    water: "medium",
    nutrients: { n: 40, p: 20, k: 16 },
    yieldQuintalsPerAcre: 24,
    pricePerQuintal: 2100,
    cultivationCostPerAcre: 17000,
    durationDays: 105,
    compostPerAcre: 400,
  },
  {
    id: "groundnut",
    name: "Groundnut",
    hi: "मूंगफली",
    te: "వేరుశనగ",
    family: "fabaceae",
    nitrogenFixing: true,
    seasons: ["kharif", "rabi", "summer"],
    soils: ["sandy", "red", "loamy"],
    water: "low",
    nutrients: { n: 10, p: 16, k: 12 },
    yieldQuintalsPerAcre: 9,
    pricePerQuintal: 6200,
    cultivationCostPerAcre: 14000,
    durationDays: 110,
    compostPerAcre: 400,
  },
  {
    id: "redgram",
    name: "Red Gram (Tur)",
    hi: "अरहर",
    te: "కంది",
    family: "fabaceae",
    nitrogenFixing: true,
    seasons: ["kharif"],
    soils: ["black", "red", "loamy"],
    water: "low",
    nutrients: { n: 8, p: 20, k: 8 },
    yieldQuintalsPerAcre: 6,
    pricePerQuintal: 7400,
    cultivationCostPerAcre: 12000,
    durationDays: 165,
    compostPerAcre: 350,
  },
  {
    id: "greengram",
    name: "Green Gram (Moong)",
    hi: "मूंग",
    te: "పెసలు",
    family: "fabaceae",
    nitrogenFixing: true,
    seasons: ["kharif", "summer"],
    soils: ["loamy", "sandy", "red", "black"],
    water: "low",
    nutrients: { n: 6, p: 16, k: 8 },
    yieldQuintalsPerAcre: 4.5,
    pricePerQuintal: 8200,
    cultivationCostPerAcre: 9000,
    durationDays: 70,
    compostPerAcre: 300,
  },
  {
    id: "cotton",
    name: "Cotton",
    hi: "कपास",
    te: "పత్తి",
    family: "malvaceae",
    nitrogenFixing: false,
    seasons: ["kharif"],
    soils: ["black", "red", "loamy"],
    water: "medium",
    nutrients: { n: 44, p: 20, k: 20 },
    yieldQuintalsPerAcre: 9,
    pricePerQuintal: 7200,
    cultivationCostPerAcre: 26000,
    durationDays: 170,
    compostPerAcre: 500,
  },
  {
    id: "tomato",
    name: "Tomato",
    hi: "टमाटर",
    te: "టమాటా",
    family: "solanaceae",
    nitrogenFixing: false,
    seasons: ["kharif", "rabi", "summer"],
    soils: ["loamy", "red", "alluvial"],
    water: "medium",
    nutrients: { n: 50, p: 30, k: 30 },
    yieldQuintalsPerAcre: 120,
    pricePerQuintal: 1100,
    cultivationCostPerAcre: 45000,
    durationDays: 120,
    compostPerAcre: 800,
  },
  {
    id: "chilli",
    name: "Chilli",
    hi: "मिर्च",
    te: "మిరప",
    family: "solanaceae",
    nitrogenFixing: false,
    seasons: ["kharif", "rabi"],
    soils: ["black", "red", "loamy"],
    water: "medium",
    nutrients: { n: 48, p: 24, k: 24 },
    yieldQuintalsPerAcre: 22,
    pricePerQuintal: 11000,
    cultivationCostPerAcre: 60000,
    durationDays: 160,
    compostPerAcre: 800,
  },
  {
    id: "wheat",
    name: "Wheat",
    hi: "गेहूँ",
    te: "గోధుమ",
    family: "poaceae",
    nitrogenFixing: false,
    seasons: ["rabi"],
    soils: ["loamy", "alluvial", "clay", "black"],
    water: "medium",
    nutrients: { n: 40, p: 20, k: 16 },
    yieldQuintalsPerAcre: 18,
    pricePerQuintal: 2400,
    cultivationCostPerAcre: 15000,
    durationDays: 120,
    compostPerAcre: 400,
  },
  {
    id: "onion",
    name: "Onion",
    hi: "प्याज",
    te: "ఉల్లి",
    family: "amaryllidaceae",
    nitrogenFixing: false,
    seasons: ["kharif", "rabi"],
    soils: ["loamy", "red", "alluvial", "black"],
    water: "medium",
    nutrients: { n: 40, p: 24, k: 24 },
    yieldQuintalsPerAcre: 100,
    pricePerQuintal: 1500,
    cultivationCostPerAcre: 40000,
    durationDays: 130,
    compostPerAcre: 700,
  },
  {
    id: "sunflower",
    name: "Sunflower",
    hi: "सूरजमुखी",
    te: "పొద్దుతిరుగుడు",
    family: "asteraceae",
    nitrogenFixing: false,
    seasons: ["rabi", "summer"],
    soils: ["black", "red", "loamy", "sandy"],
    water: "low",
    nutrients: { n: 24, p: 16, k: 12 },
    yieldQuintalsPerAcre: 7,
    pricePerQuintal: 6000,
    cultivationCostPerAcre: 12000,
    durationDays: 95,
    compostPerAcre: 350,
  },
  {
    id: "sugarcane",
    name: "Sugarcane",
    hi: "गन्ना",
    te: "చెరకు",
    family: "poaceae",
    nitrogenFixing: false,
    seasons: ["kharif", "summer"],
    soils: ["loamy", "clay", "alluvial", "black"],
    water: "high",
    nutrients: { n: 100, p: 40, k: 40 },
    yieldQuintalsPerAcre: 400,
    pricePerQuintal: 340,
    cultivationCostPerAcre: 65000,
    durationDays: 330,
    compostPerAcre: 1000,
  },
];

export const SOIL_TYPES: SoilType[] = ["black", "red", "sandy", "loamy", "clay", "alluvial"];
export const SEASONS: Season[] = ["kharif", "rabi", "summer"];
export const WATER_LEVELS: WaterAvailability[] = ["low", "medium", "high"];
export const GROWTH_STAGES: GrowthStage[] = [
  "sowing",
  "vegetative",
  "flowering",
  "fruiting",
  "maturity",
];

/** Look up a crop profile by id. Returns undefined for unknown ids. */
export function getCrop(id: string): CropProfile | undefined {
  return CROPS.find((crop) => crop.id === id);
}

/** Localised crop label, e.g. "Groundnut (వేరుశనగ)". */
export function cropLabel(crop: CropProfile, language: string): string {
  if (language === "hi") return `${crop.hi} (${crop.name})`;
  if (language === "te") return `${crop.te} (${crop.name})`;
  return crop.name;
}

/**
 * Localised crop label with an emoji prefix for dropdowns, e.g.
 * "🥜 Groundnut (వేరుశనగ)" — keeps text selection but adds a visual cue.
 */
export function cropOptionLabel(crop: CropProfile, language: string): string {
  const emoji = optionEmoji(crop.id);
  return emoji ? `${emoji} ${cropLabel(crop, language)}` : cropLabel(crop, language);
}
