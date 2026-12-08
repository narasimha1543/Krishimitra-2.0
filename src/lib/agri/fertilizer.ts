/**
 * Module 2 — Fertilizer Calculator.
 *
 * Converts a crop's per-acre nutrient demand into actual quantities of
 * Urea / DAP / MOP, credits nutrients already applied, adjusts for soil type
 * and growth stage, and returns a costed application schedule.
 */
import { getCrop, type GrowthStage, type SoilType } from "./crops";
import { msg, type Msg } from "./message";

/** Nutrient content of common Indian fertilizers (fraction of product weight). */
const UREA_N = 0.46;
const DAP_N = 0.18;
const DAP_P = 0.46;
const MOP_K = 0.6;

/** Indicative retail prices in rupees per kg. */
export const PRICES = {
  urea: 6.5,
  dap: 27,
  mop: 17.5,
  compost: 3,
  micronutrient: 90,
} as const;

/** Soil-type multipliers on nutrient demand (poorer soils need more). */
const SOIL_FACTOR: Record<SoilType, number> = {
  black: 0.9,
  clay: 0.95,
  alluvial: 0.9,
  loamy: 1,
  red: 1.1,
  sandy: 1.2,
};

/** Share of the season's total dose applied at each growth stage. */
const STAGE_SHARE: Record<GrowthStage, { n: number; p: number; k: number }> = {
  sowing: { n: 0.25, p: 1, k: 0.5 },
  vegetative: { n: 0.4, p: 0, k: 0.2 },
  flowering: { n: 0.25, p: 0, k: 0.3 },
  fruiting: { n: 0.1, p: 0, k: 0.2 },
  maturity: { n: 0, p: 0, k: 0 },
};

export interface FertilizerInput {
  cropId: string;
  areaAcres: number;
  soilType: SoilType;
  stage: GrowthStage;
  /** Nutrients already applied this season, in kg of product. */
  previousUreaKg?: number;
  previousDapKg?: number;
  previousMopKg?: number;
  useOrganic?: boolean;
}

export interface FertilizerLine {
  key: "urea" | "dap" | "mop" | "compost" | "micronutrient";
  label: Msg;
  quantityKg: number;
  cost: number;
  note: Msg;
}

export interface FertilizerScheduleStep {
  when: Msg;
  what: Msg;
}

export interface FertilizerResult {
  cropId: string;
  cropName: string;
  areaAcres: number;
  stage: GrowthStage;
  demand: { n: number; p: number; k: number };
  lines: FertilizerLine[];
  totalCost: number;
  schedule: FertilizerScheduleStep[];
  advice: Msg[];
}

function round(value: number, step = 0.5): number {
  return Math.max(0, Math.round(value / step) * step);
}

/**
 * Calculate the fertilizer plan for the requested growth stage.
 * @throws Error when the crop id is unknown or the area is not positive.
 */
export function calculateFertilizer(input: FertilizerInput): FertilizerResult {
  const crop = getCrop(input.cropId);
  if (!crop) throw new Error("err.unknownCrop");
  if (!(input.areaAcres > 0)) throw new Error("err.area");

  const soilFactor = SOIL_FACTOR[input.soilType] ?? 1;
  const share = STAGE_SHARE[input.stage];

  // Season demand for the whole plot, then the part due at this stage.
  const seasonN = crop.nutrients.n * input.areaAcres * soilFactor;
  const seasonP = crop.nutrients.p * input.areaAcres * soilFactor;
  const seasonK = crop.nutrients.k * input.areaAcres * soilFactor;

  // Credit nutrients already supplied by earlier applications this season.
  const appliedN = (input.previousUreaKg ?? 0) * UREA_N + (input.previousDapKg ?? 0) * DAP_N;
  const appliedP = (input.previousDapKg ?? 0) * DAP_P;
  const appliedK = (input.previousMopKg ?? 0) * MOP_K;

  const needN = Math.max(0, seasonN * share.n - Math.max(0, appliedN - seasonN * (1 - share.n)));
  const needP = Math.max(0, seasonP * share.p - appliedP);
  const needK = Math.max(0, seasonK * share.k - Math.max(0, appliedK - seasonK * (1 - share.k)));

  // DAP first (it carries all the phosphorus), then top up nitrogen with urea.
  const dapKg = round(needP / DAP_P);
  const nFromDap = dapKg * DAP_N;
  const ureaKg = round(Math.max(0, needN - nFromDap) / UREA_N);
  const mopKg = round(needK / MOP_K);
  const compostKg =
    input.useOrganic === false ? 0 : round(crop.compostPerAcre * input.areaAcres, 25);
  const microKg =
    input.stage === "sowing" || input.stage === "flowering" ? round(2 * input.areaAcres, 0.5) : 0;

  const allLines: FertilizerLine[] = [
    {
      key: "urea",
      label: msg("fert.urea.label"),
      quantityKg: ureaKg,
      cost: Math.round(ureaKg * PRICES.urea),
      note: msg("fert.urea.note"),
    },
    {
      key: "dap",
      label: msg("fert.dap.label"),
      quantityKg: dapKg,
      cost: Math.round(dapKg * PRICES.dap),
      note: msg("fert.dap.note"),
    },
    {
      key: "mop",
      label: msg("fert.mop.label"),
      quantityKg: mopKg,
      cost: Math.round(mopKg * PRICES.mop),
      note: msg("fert.mop.note"),
    },
    {
      key: "compost",
      label: msg("fert.compost.label"),
      quantityKg: compostKg,
      cost: Math.round(compostKg * PRICES.compost),
      note: msg("fert.compost.note"),
    },
    {
      key: "micronutrient",
      label: msg("fert.micro.label"),
      quantityKg: microKg,
      cost: Math.round(microKg * PRICES.micronutrient),
      note: msg("fert.micro.note"),
    },
  ];
  const lines = allLines.filter((line) => line.quantityKg > 0);

  const totalCost = lines.reduce((sum, line) => sum + line.cost, 0);

  const schedule: FertilizerScheduleStep[] = [
    { when: msg("fert.sch.basal"), what: msg("fert.sch.basalWhat") },
    { when: msg("fert.sch.d20"), what: msg("fert.sch.d20What") },
    { when: msg("fert.sch.d45"), what: msg("fert.sch.d45What") },
    { when: msg("fert.sch.flower"), what: msg("fert.sch.flowerWhat") },
  ];

  const advice: Msg[] = [
    msg("fert.adv.dry"),
    msg("fert.adv.soil", input.soilType, Math.round((soilFactor - 1) * 100)),
  ];
  if (crop.nutrients.n <= 12) {
    advice.push(msg("fert.adv.legume"));
  }
  if (appliedN > 0 || appliedP > 0 || appliedK > 0) {
    advice.push(msg("fert.adv.credit"));
  }
  if (input.stage === "maturity") {
    advice.push(msg("fert.adv.maturity"));
  }

  return {
    cropId: crop.id,
    cropName: crop.name,
    areaAcres: input.areaAcres,
    stage: input.stage,
    demand: { n: Math.round(seasonN), p: Math.round(seasonP), k: Math.round(seasonK) },
    lines,
    totalCost,
    schedule,
    advice,
  };
}
