/**
 * Spoken-language matching for the Talk to KrishiMitra conversation.
 *
 * Turns free-form farmer speech (Telugu, Hindi or English) into the machine
 * values the existing advisory engines already accept. No new agronomic logic
 * lives here — matching only routes answers into `recommendRotation`,
 * `calculateFertilizer` and `diagnoseDisease`.
 */
import { CROPS } from "@/lib/agri/crops";

type StringMap = Record<string, string[]>;

/* ------------------------------------------------------------ crop names */

/** Local aliases beyond the names already in the knowledge base. */
const CROP_ALIASES: StringMap = {
  rice: ["paddy", "धान", "चावल", "ధాన్యం"],
  maize: ["corn", "भुट्टा"],
  groundnut: ["peanut", "వేరుశనగ గింజ"],
  redgram: ["arhar", "toor", "కంది"],
  greengram: ["mung", "పెసర"],
  chilli: ["chili", "chillie", "pepper", "మిర్చి"],
  onion: ["pyaaz"],
};

/** id → lowercase aliases (knowledge-base names + hand-added aliases). */
const CROP_INDEX: { id: string; aliases: string[] }[] = CROPS.map((crop) => ({
  id: crop.id,
  aliases: [
    crop.id,
    crop.name.toLowerCase(),
    crop.hi.toLowerCase(),
    crop.te.toLowerCase(),
    ...(CROP_ALIASES[crop.id] ?? []),
  ].map((alias) => alias.toLowerCase()),
})).sort((a, b) => longestAlias(b) - longestAlias(a));

function longestAlias(entry: { aliases: string[] }): number {
  return Math.max(...entry.aliases.map((alias) => alias.length));
}

/** Find a crop id mentioned anywhere in the utterance, or null. */
export function matchCropId(text: string): string | null {
  const haystack = text.toLowerCase();
  for (const entry of CROP_INDEX) {
    if (entry.aliases.some((alias) => alias.length > 1 && haystack.includes(alias))) {
      return entry.id;
    }
  }
  return null;
}

/* ----------------------------------------------------------- enum values */

const WATER_KEYWORDS: StringMap = {
  low: ["less", "low", "little", "scanty", "scarce", "कम", "थोड़ा", "తక్కువ", "కొద్ది"],
  medium: [
    "medium",
    "normal",
    "enough",
    "ok",
    "okay",
    "good",
    "moderate",
    "ठीक",
    "मध्यम",
    "पर्याप्त",
    "सामान्य",
    "సరిపడా",
    "మధ్యస్థం",
  ],
  high: [
    "high",
    "more",
    "plenty",
    "lots",
    "much",
    "full",
    "अधिक",
    "ज़्यादा",
    "खूब",
    "చాలా",
    "ఎక్కువ",
  ],
};

const SOIL_KEYWORDS: StringMap = {
  black: ["black", "काली", "నల్ల"],
  red: ["red", "लाल", "ఎర్ర"],
  sandy: ["sandy", "sand", "बलुई", "रेत", "ఇసుక"],
  loamy: ["loamy", "loam", "दोमट", "గరప"],
  clay: ["clay", "चिकनी", "బంక"],
  alluvial: ["alluvial", "जलोढ़", "ఒండ్రు"],
};

const SEASON_KEYWORDS: StringMap = {
  kharif: ["kharif", "monsoon", "rainy season", "खरीफ", "मानसून", "ఖరీఫ్", "వర్షాకాలం"],
  rabi: ["rabi", "winter", "रबी", "सर्दी", "రబీ", "శీతాకాలం"],
  summer: ["summer", "गर्मी", "వేసవి"],
};

const STAGE_KEYWORDS: StringMap = {
  sowing: ["sowing", "sow", "seed", "बुवाई", "విత్తన"],
  vegetative: ["vegetative", "growing", "leaf stage", "पौध", "ఆకు దశ"],
  flowering: ["flower", "फूल", "పూత"],
  fruiting: ["fruit", "फल", "కాయ"],
  maturity: ["mature", "maturity", "ripe", "harvest", "पकाव", "पका", "పక్వ"],
};

function matchEnum(text: string, keywords: StringMap): string | null {
  const haystack = text.toLowerCase();
  for (const [value, words] of Object.entries(keywords)) {
    if (words.some((word) => haystack.includes(word))) return value;
  }
  return null;
}

export function matchWaterLevel(text: string): string | null {
  return matchEnum(text, WATER_KEYWORDS);
}

export function matchSoilType(text: string): string | null {
  return matchEnum(text, SOIL_KEYWORDS);
}

export function matchSeason(text: string): string | null {
  return matchEnum(text, SEASON_KEYWORDS);
}

export function matchStage(text: string): string | null {
  return matchEnum(text, STAGE_KEYWORDS);
}

/* ------------------------------------------------------------- numbers */

const WORD_NUMBERS: string[][] = [
  ["zero", "shunya", "शून्य", "సున్నా"],
  ["one", "ek", "एक", "ఒకటి"],
  ["two", "do", "दो", "రెండు"],
  ["three", "teen", "तीन", "మూడు"],
  ["four", "char", "चार", "నాలుగు"],
  ["five", "paanch", "पांच", "ఐదు"],
  ["six", "chhe", "छह", "ఆరు"],
  ["seven", "saat", "सात", "ఏడు"],
  ["eight", "aath", "आठ", "ఎనిమిది"],
  ["nine", "nau", "नौ", "తొమ్మిది"],
  ["ten", "das", "दस", "పది"],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  [],
  ["twenty", "bees", "बीस", "ఇరవై"],
];

/** Normalise Devanagari / Telugu digits to ASCII digits. */
function normaliseDigits(text: string): string {
  const devanagari = "०१२३४५६७८९";
  const telugu = "౦౧౨౩౪౫౬౭౮౯";
  // Only the digit ranges themselves — a broad [०-౯] class would swallow the
  // letters in between (e.g. the Telugu "ర" in "రెండు").
  return text.replace(/[०-९౦-౯]/g, (char) => {
    const devIndex = devanagari.indexOf(char);
    if (devIndex >= 0) return String(devIndex);
    const teIndex = telugu.indexOf(char);
    return teIndex >= 0 ? String(teIndex) : char;
  });
}

/**
 * Extract a positive number from speech, e.g. "2.5 acres", "दो एकड़",
 * "రెండు ఎకరాలు". Returns null when no number is understood.
 */
export function parseNumber(text: string): number | null {
  const normalised = normaliseDigits(text);
  const digits = normalised.match(/(\d+(?:\.\d+)?)/);
  if (digits) {
    const value = Number(digits[1]);
    return Number.isFinite(value) ? value : null;
  }
  // Word numbers are matched on whole tokens only, so "एकड़" (acre) does not
  // accidentally match "एक" (one).
  const tokens = normalised
    .toLowerCase()
    .split(/[\s,.!?;:(){}[\]]+/)
    .filter(Boolean);
  for (const token of tokens) {
    const index = WORD_NUMBERS.findIndex((words) => words.includes(token));
    if (index >= 0) return index;
  }
  return null;
}

/* -------------------------------------------------------------- intents */

export type VoiceIntent = "rotation" | "fertilizer" | "disease" | "weather";

const INTENT_KEYWORDS: Record<VoiceIntent, string[]> = {
  rotation: [
    "which crop",
    "what crop",
    "next crop",
    "crop rotation",
    "rotate",
    "grow",
    "कौन सी फसल",
    "कौन सी फ़सल",
    "अगली फसल",
    "फसल चक्र",
    "ఏ పంట",
    "తర్వాత పంట",
    "పంట మార్పిడి",
    "ఏ పంట వేయాలి",
  ],
  fertilizer: [
    "fertilizer",
    "fertiliser",
    "urea",
    "dap",
    "potash",
    "compost",
    "खाद",
    "उर्वरक",
    "यूरिया",
    "ఎరువు",
    "ఎరువులు",
    "యూరియా",
  ],
  disease: [
    "disease",
    "pest",
    "insect",
    "fungus",
    "spots",
    "yellow",
    "wilt",
    "blight",
    "rot",
    "रोग",
    "कीट",
    "धब्बे",
    "पीले",
    "తెగులు",
    "పురుగు",
    "మచ్చలు",
    "పసుపు",
  ],
  weather: [
    "weather",
    "rain",
    "temperature",
    "forecast",
    "मौसम",
    "बारिश",
    "तापमान",
    "వాతావరణం",
    "వర్షం",
    "ఉష్ణోగ్రత",
  ],
};

/** Detect what the farmer is asking about. Checks disease first — symptom
 *  words are the most specific — then fertiliser, rotation, weather. */
export function detectIntent(text: string): VoiceIntent | null {
  const haystack = text.toLowerCase();
  const order: VoiceIntent[] = ["disease", "fertilizer", "rotation", "weather"];
  for (const intent of order) {
    if (INTENT_KEYWORDS[intent].some((keyword) => haystack.includes(keyword))) return intent;
  }
  return null;
}
