/**
 * Shared visual vocabulary for the visual-first modules.
 *
 * One icon language across the app: water 💧, fertilizer 🧪, weeding 🌿,
 * inspection 🔍, flowering 🌸, harvest 🌾, confirm ✅. Used by the calendar
 * day cards and weather alerts so farmers recognise activities by picture.
 */

/** Emoji for each calendar task key (cal.t0 … cal.t12). */
export const TASK_EMOJI: Record<string, string> = {
  "cal.t0": "🌱",
  "cal.t1": "💧",
  "cal.t2": "🧪",
  "cal.t3": "🌿",
  "cal.t4": "🧪",
  "cal.t5": "🔍",
  "cal.t6": "💧",
  "cal.t7": "🧪",
  "cal.t8": "🌸",
  "cal.t9": "🔍",
  "cal.t10": "💧",
  "cal.t11": "✅",
  "cal.t12": "🌾",
};

export function taskEmoji(taskKey: string): string {
  return TASK_EMOJI[taskKey] ?? "📌";
}

/** Emoji for each weather farm alert id. */
export const ALERT_EMOJI: Record<string, string> = {
  rain: "🌧️",
  heat: "🌡️",
  wind: "💨",
};

export function alertEmoji(alertId: string): string {
  return ALERT_EMOJI[alertId] ?? "⚠️";
}
