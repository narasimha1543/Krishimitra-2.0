/**
 * Module 1 — Crop Rotation Advisor.
 *
 * A transparent scoring engine: every candidate crop is scored against soil
 * suitability, season fit, water availability, rotation hygiene (family change,
 * nitrogen restoration) and expected profitability. Each score contributes a
 * human-readable reason so the farmer sees *why* a crop was suggested.
 */
import {
  CROPS,
  getCrop,
  type CropProfile,
  type Season,
  type SoilType,
  type WaterAvailability,
} from "./crops";
import { msg, type Msg } from "./message";

export interface RotationInput {
  currentCrop: string;
  previousCrop: string;
  soilType: SoilType;
  season: Season;
  water: WaterAvailability;
  areaAcres: number;
  location?: string;
}

export interface RotationSuggestion {
  cropId: string;
  cropName: string;
  score: number;
  /** 0-100 confidence derived from the score. */
  match: number;
  reasons: Msg[];
  warnings: Msg[];
  estimatedProfit: number;
  estimatedRevenue: number;
  estimatedCost: number;
  durationDays: number;
}

export interface RotationResult {
  top: RotationSuggestion;
  alternatives: RotationSuggestion[];
  soilNote: Msg;
}

const WATER_RANK: Record<WaterAvailability, number> = { low: 1, medium: 2, high: 3 };

/** Rough nitrogen status of the soil after the last two crops. */
function nitrogenStatus(
  previous?: CropProfile,
  current?: CropProfile,
): "depleted" | "balanced" | "rich" {
  const fixers = [previous, current].filter((c) => c?.nitrogenFixing).length;
  const heavyFeeders = [previous, current].filter((c) => c && c.nutrients.n >= 40).length;
  if (fixers >= 1 && heavyFeeders === 0) return "rich";
  if (heavyFeeders >= 2) return "depleted";
  return "balanced";
}

function scoreCandidate(
  candidate: CropProfile,
  input: RotationInput,
  current: CropProfile | undefined,
  previous: CropProfile | undefined,
  nStatus: "depleted" | "balanced" | "rich",
): RotationSuggestion {
  const reasons: Msg[] = [];
  const warnings: Msg[] = [];
  let score = 0;

  // 1. Season fit — a hard requirement.
  if (candidate.seasons.includes(input.season)) {
    score += 25;
    reasons.push(msg("rot.seasonFit", input.season));
  } else {
    score -= 40;
    warnings.push(msg("rot.seasonBad", input.season));
  }

  // 2. Soil suitability.
  if (candidate.soils.includes(input.soilType)) {
    score += 20;
    reasons.push(msg("rot.soilGood", input.soilType));
  } else {
    score -= 15;
    warnings.push(msg("rot.soilBad", input.soilType));
  }

  // 3. Water availability.
  const need = WATER_RANK[candidate.water];
  const have = WATER_RANK[input.water];
  if (need <= have) {
    score += 15;
    if (need < have) reasons.push(msg("rot.waterLess"));
    else reasons.push(msg("rot.waterMatch"));
  } else {
    score -= 25;
    warnings.push(msg("rot.waterHigh"));
  }

  // 4. Rotation hygiene — never repeat the same crop or family.
  if (current && candidate.id === current.id) {
    score -= 35;
    warnings.push(msg("rot.sameCrop"));
  } else if (current && candidate.family === current.family) {
    score -= 18;
    warnings.push(msg("rot.sameFamily"));
  } else {
    score += 15;
    reasons.push(msg("rot.breaksCycle"));
  }
  if (previous && candidate.family === previous.family && candidate.id !== (current?.id ?? "")) {
    score -= 8;
    warnings.push(msg("rot.prevFamily"));
  }

  // 5. Soil nitrogen restoration.
  if (nStatus === "depleted" && candidate.nitrogenFixing) {
    score += 22;
    reasons.push(msg("rot.restoresN"));
  } else if (nStatus === "depleted" && candidate.nutrients.n >= 40) {
    score -= 14;
    warnings.push(msg("rot.heavyFeeder"));
  } else if (candidate.nitrogenFixing) {
    score += 10;
    reasons.push(msg("rot.legume"));
  }

  // 6. Economics.
  const revenue = candidate.yieldQuintalsPerAcre * candidate.pricePerQuintal * input.areaAcres;
  const cost = candidate.cultivationCostPerAcre * input.areaAcres;
  const profit = Math.round(revenue - cost);
  const profitPerAcre = profit / Math.max(input.areaAcres, 0.1);
  if (profitPerAcre >= 40000) {
    score += 18;
    reasons.push(msg("rot.highProfit"));
  } else if (profitPerAcre >= 20000) {
    score += 10;
    reasons.push(msg("rot.goodReturns"));
  } else if (profitPerAcre < 8000) {
    score -= 6;
    warnings.push(msg("rot.thinMargin"));
  }

  // 7. Short-duration bonus for low-water situations.
  if (input.water === "low" && candidate.durationDays <= 100) {
    score += 8;
    reasons.push(msg("rot.shortDuration"));
  }

  return {
    cropId: candidate.id,
    cropName: candidate.name,
    score,
    match: Math.max(5, Math.min(99, Math.round(50 + score * 0.55))),
    reasons,
    warnings,
    estimatedProfit: profit,
    estimatedRevenue: Math.round(revenue),
    estimatedCost: Math.round(cost),
    durationDays: candidate.durationDays,
  };
}

/** Run the rotation advisor. Throws if no crop can be scored (never in practice). */
export function recommendRotation(input: RotationInput): RotationResult {
  const current = getCrop(input.currentCrop);
  const previous = getCrop(input.previousCrop);
  const nStatus = nitrogenStatus(previous, current);

  const ranked = CROPS.map((candidate) =>
    scoreCandidate(candidate, input, current, previous, nStatus),
  ).sort((a, b) => b.score - a.score);

  const soilNote =
    nStatus === "depleted"
      ? msg("rot.soilDepleted")
      : nStatus === "rich"
        ? msg("rot.soilRich")
        : msg("rot.soilAverage");

  const [top, ...rest] = ranked;
  if (!top) throw new Error("err.noCrop");
  return { top, alternatives: rest.slice(0, 3), soilNote };
}
