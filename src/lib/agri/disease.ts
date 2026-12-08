/**
 * Module 3 — Crop Disease Assistant (voice or text symptoms).
 *
 * Matches the farmer's spoken/typed description against a symptom knowledge
 * base in English, Hindi and Telugu, then refines confidence with three
 * follow-up answers (flowering, spot shape, recent rain) plus optional photo.
 */

export interface DiseaseProfile {
  id: string;
  name: string;
  hi: string;
  te: string;
  crops: string[];
  /** Lower-case keywords in en/hi/te that suggest this disease. */
  keywords: string[];
  favouredByRain: boolean;
  /** Typically appears around flowering / fruiting. */
  favouredByFlowering: boolean;
  circularSpots: boolean;
  treatments: string[];
  prevention: string[];
}

export const DISEASES: DiseaseProfile[] = [
  {
    id: "early_blight",
    name: "Early Blight",
    hi: "अगेती झुलसा",
    te: "ఆకుమచ్చ తెగులు",
    crops: ["tomato", "chilli", "onion"],
    keywords: [
      "yellow spot",
      "yellow spots",
      "brown spot",
      "concentric",
      "ring",
      "lower leaves",
      "पीले धब्बे",
      "भूरे धब्बे",
      "पत्ती धब्बा",
      "పసుపు మచ్చలు",
      "గోధుమ మచ్చలు",
      "ఆకు మచ్చ",
    ],
    favouredByRain: true,
    favouredByFlowering: true,
    circularSpots: true,
    treatments: ["dis.early_blight.t1", "dis.early_blight.t2", "dis.early_blight.t3"],
    prevention: ["dis.early_blight.p1", "dis.early_blight.p2", "dis.early_blight.p3"],
  },
  {
    id: "late_blight",
    name: "Late Blight",
    hi: "पिछेती झुलसा",
    te: "ఆలస్య ఎండు తెగులు",
    crops: ["tomato"],
    keywords: [
      "water soaked",
      "black patch",
      "white mould",
      "rotting stem",
      "damp",
      "काले धब्बे",
      "गलन",
      "सड़न",
      "నల్ల మచ్చలు",
      "కుళ్ళు",
      "తడి మచ్చ",
    ],
    favouredByRain: true,
    favouredByFlowering: false,
    circularSpots: false,
    treatments: ["dis.late_blight.t1", "dis.late_blight.t2"],
    prevention: ["dis.late_blight.p1", "dis.late_blight.p2"],
  },
  {
    id: "powdery_mildew",
    name: "Powdery Mildew",
    hi: "चूर्णिल आसिता",
    te: "బూజు తెగులు",
    crops: ["chilli", "tomato", "onion", "greengram"],
    keywords: [
      "white powder",
      "white coating",
      "dusty leaves",
      "flour",
      "सफेद पाउडर",
      "सफेद परत",
      "తెల్ల పొడి",
      "తెల్లని పూత",
    ],
    favouredByRain: false,
    favouredByFlowering: true,
    circularSpots: false,
    treatments: ["dis.powdery_mildew.t1", "dis.powdery_mildew.t2"],
    prevention: ["dis.powdery_mildew.p1", "dis.powdery_mildew.p2"],
  },
  {
    id: "leaf_curl_virus",
    name: "Leaf Curl Virus",
    hi: "पत्ती मरोड़ विषाणु",
    te: "ఆకు ముడత వైరస్",
    crops: ["tomato", "chilli", "cotton"],
    keywords: [
      "curl",
      "curling",
      "twisted leaves",
      "stunted",
      "whitefly",
      "मुड़ना",
      "मरोड़",
      "सफेद मक्खी",
      "ముడత",
      "వంకర ఆకులు",
      "తెల్లదోమ",
    ],
    favouredByRain: false,
    favouredByFlowering: false,
    circularSpots: false,
    treatments: ["dis.leaf_curl_virus.t1", "dis.leaf_curl_virus.t2", "dis.leaf_curl_virus.t3"],
    prevention: ["dis.leaf_curl_virus.p1", "dis.leaf_curl_virus.p2"],
  },
  {
    id: "blast",
    name: "Rice Blast",
    hi: "धान का झोंका रोग",
    te: "అగ్గి తెగులు",
    crops: ["rice"],
    keywords: [
      "spindle",
      "diamond spot",
      "neck rot",
      "drying panicle",
      "paddy spot",
      "धान धब्बा",
      "गर्दन सड़न",
      "వరి మచ్చ",
      "కంకి ఎండు",
    ],
    favouredByRain: true,
    favouredByFlowering: true,
    circularSpots: false,
    treatments: ["dis.blast.t1", "dis.blast.t2"],
    prevention: ["dis.blast.p1", "dis.blast.p2"],
  },
  {
    id: "wilt",
    name: "Fusarium Wilt",
    hi: "उकठा रोग",
    te: "ఎండు తెగులు",
    crops: ["tomato", "redgram", "cotton", "chilli"],
    keywords: [
      "wilting",
      "drooping",
      "plant dying",
      "one side dry",
      "root rot",
      "मुरझाना",
      "सूखना",
      "जड़ सड़न",
      "వాడిపోవడం",
      "ఎండిపోవడం",
      "వేరు కుళ్ళు",
    ],
    favouredByRain: false,
    favouredByFlowering: false,
    circularSpots: false,
    treatments: ["dis.wilt.t1", "dis.wilt.t2"],
    prevention: ["dis.wilt.p1", "dis.wilt.p2"],
  },
  {
    id: "aphid_attack",
    name: "Aphid / Sucking Pest Attack",
    hi: "माहू कीट",
    te: "పేనుబంక",
    crops: ["cotton", "chilli", "greengram", "redgram", "maize"],
    keywords: [
      "sticky leaves",
      "insects under leaf",
      "ants",
      "black insects",
      "honeydew",
      "चिपचिपा",
      "कीड़े",
      "चींटी",
      "జిగట",
      "పురుగులు",
      "చీమలు",
    ],
    favouredByRain: false,
    favouredByFlowering: true,
    circularSpots: false,
    treatments: ["dis.aphid_attack.t1", "dis.aphid_attack.t2"],
    prevention: ["dis.aphid_attack.p1", "dis.aphid_attack.p2"],
  },
];

export interface DiseaseFollowUp {
  flowering: boolean | null;
  circularSpots: boolean | null;
  recentRain: boolean | null;
}

export interface DiseaseInput {
  transcript: string;
  cropId?: string;
  followUp: DiseaseFollowUp;
  hasImage?: boolean;
}

export interface DiseaseMatch {
  diseaseId: string;
  name: string;
  hi: string;
  te: string;
  confidence: number;
  matchedSymptoms: string[];
  treatments: string[];
  prevention: string[];
}

export interface DiseaseResult {
  top: DiseaseMatch | null;
  others: DiseaseMatch[];
  notes: string[];
}

/**
 * Score every disease against the transcript and follow-up answers.
 * Returns `top: null` when nothing matched so the UI can ask for more detail.
 */
export function diagnoseDisease(input: DiseaseInput): DiseaseResult {
  const text = input.transcript.toLowerCase().trim();
  const notes: string[] = [];

  const scored = DISEASES.map((disease) => {
    let score = 0;
    const matched: string[] = [];

    for (const keyword of disease.keywords) {
      if (text.length > 2 && text.includes(keyword.toLowerCase())) {
        score += 12;
        matched.push(keyword);
      }
    }

    if (input.cropId && disease.crops.includes(input.cropId)) score += 14;
    else if (input.cropId) score -= 8;

    if (input.followUp.circularSpots !== null) {
      score += input.followUp.circularSpots === disease.circularSpots ? 10 : -6;
    }
    if (input.followUp.recentRain !== null) {
      score += input.followUp.recentRain === disease.favouredByRain ? 10 : -5;
    }
    if (input.followUp.flowering !== null) {
      score += input.followUp.flowering === disease.favouredByFlowering ? 8 : -4;
    }
    if (input.hasImage) score += 4; // a photo makes the reading more reliable

    return { disease, score, matched };
  }).sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || best.score <= 0) {
    return {
      top: null,
      others: [],
      notes: ["dis.note.detail"],
    };
  }

  const total = scored.filter((s) => s.score > 0).reduce((sum, s) => sum + s.score, 0) || 1;
  const toMatch = (entry: (typeof scored)[number]): DiseaseMatch => ({
    diseaseId: entry.disease.id,
    name: entry.disease.name,
    hi: entry.disease.hi,
    te: entry.disease.te,
    confidence: Math.max(20, Math.min(96, Math.round((entry.score / total) * 100) + 20)),
    matchedSymptoms: entry.matched,
    treatments: entry.disease.treatments,
    prevention: entry.disease.prevention,
  });

  if (best.matched.length === 0) {
    notes.push("dis.note.answers");
  }
  if (!input.cropId) notes.push("dis.note.selectCrop");
  if (input.hasImage) notes.push("dis.note.photo");
  notes.push("dis.note.officer");

  return {
    top: toMatch(best),
    others: scored
      .filter((s) => s.score > 0)
      .slice(1, 3)
      .map(toMatch),
    notes,
  };
}
