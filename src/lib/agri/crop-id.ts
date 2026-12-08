/**
 * Maps legacy display names ("Rice", "धान", "వరి", "Tomato"…) and near-miss
 * spellings to the stable crop ids used by the knowledge base. Calendar rows
 * written before id normalisation store display names; this restores them.
 */
import { CROPS } from "./crops";

const BY_NAME = new Map<string, string>();
for (const crop of CROPS) {
  BY_NAME.set(crop.name.toLowerCase(), crop.id);
  BY_NAME.set(crop.name.toLowerCase().replace(/\s*\(.*\)\s*/, ""), crop.id);
  BY_NAME.set(crop.hi, crop.id);
  BY_NAME.set(crop.te, crop.id);
}

const ALIASES: Record<string, string> = {
  // English variants
  "red gram": "redgram",
  "redgram (tur)": "redgram",
  tur: "redgram",
  arhar: "redgram",
  moong: "greengram",
  "green gram": "greengram",
  mung: "greengram",
  "ground nut": "groundnut",
  paddy: "rice",
  dhan: "rice",
  mirch: "chilli",
  mirchi: "chilli",
  ganna: "sugarcane",
  "sugar cane": "sugarcane",
  // Hindi
  धान: "rice",
  मक्का: "maize",
  मूंगफली: "groundnut",
  अरहर: "redgram",
  मूंग: "greengram",
  कपास: "cotton",
  टमाटर: "tomato",
  मिर्च: "chilli",
  गेहूँ: "wheat",
  गेहूं: "wheat",
  प्याज: "onion",
  सूरजमुखी: "sunflower",
  गन्ना: "sugarcane",
  // Telugu
  వరి: "rice",
  మొక్కజొన్న: "maize",
  వేరుశనగ: "groundnut",
  కంది: "redgram",
  పెసలు: "greengram",
  పత్తి: "cotton",
  టమాటా: "tomato",
  మిరప: "chilli",
  గోధుమ: "wheat",
  ఉల్లి: "onion",
  పొద్దుతిరుగుడు: "sunflower",
  చెరకు: "sugarcane",
};

/**
 * Normalise a free-text crop value to a knowledge-base id.
 * Unknown values are returned trimmed, so nothing is ever lost.
 */
export function normalizeCropId(raw: string): string {
  const value = raw.trim().toLowerCase();
  if (value === "") return "";
  if (BY_NAME.has(value)) return BY_NAME.get(value)!;
  if (ALIASES[value]) return ALIASES[value]!;
  // Trailing "(tur)" style suffixes and plural forms.
  const stripped = value.replace(/\s*\(.*\)\s*/, "");
  const candidates = [stripped, stripped.replace(/s$/, ""), stripped.replace(/es$/, "")];
  for (const candidate of candidates) {
    if (BY_NAME.has(candidate)) return BY_NAME.get(candidate)!;
    if (ALIASES[candidate]) return ALIASES[candidate]!;
  }
  return raw.trim();
}
