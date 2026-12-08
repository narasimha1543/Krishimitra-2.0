/**
 * Emoji glyphs for farmer-friendly visual selection.
 *
 * Kept separate from the agronomic knowledge base so the data stays pure.
 * Used by VisualSelect cards and as prefixes in dropdown options, so farmers
 * with limited literacy can recognise choices by picture, not just by text.
 */

/** Emoji for each machine id in the option sets (crops, soils, water, seasons, stages). */
export const OPTION_EMOJI: Record<string, string> = {
  /* crops */
  rice: "🌾",
  maize: "🌽",
  groundnut: "🥜",
  redgram: "🫘",
  greengram: "🌱",
  cotton: "🧵",
  tomato: "🍅",
  chilli: "🌶️",
  wheat: "🌾",
  onion: "🧅",
  sunflower: "🌻",
  sugarcane: "🎋",
  /* soil */
  black: "⬛",
  red: "🟥",
  sandy: "🟨",
  loamy: "🟫",
  clay: "🟤",
  alluvial: "🟦",
  /* water */
  low: "💧",
  medium: "💧💧",
  high: "💧💧💧",
  /* season */
  kharif: "🌧️",
  rabi: "❄️",
  summer: "☀️",
  /* growth stage */
  sowing: "🌱",
  vegetative: "🌿",
  flowering: "🌸",
  fruiting: "🍈",
  maturity: "🌾",
};

/** Emoji for a machine value, or empty string when unknown. */
export function optionEmoji(value: string): string {
  return OPTION_EMOJI[value] ?? "";
}
