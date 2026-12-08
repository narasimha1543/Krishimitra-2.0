/**
 * Text-to-speech helpers built on the browser SpeechSynthesis API.
 *
 * Used by the Listen buttons and the Talk to KrishiMitra conversation. All
 * functions are safe to call during SSR (they no-op without a window).
 */

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function isOnline(): boolean {
  return typeof navigator === "undefined" || navigator.onLine !== false;
}

function pickVoice(locale: string): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const base = locale.split("-")[0]?.toLowerCase() ?? "";
  const norm = (lang: string) => lang.replace("_", "-").toLowerCase();
  return (
    voices.find((voice) => norm(voice.lang) === locale.toLowerCase()) ??
    voices.find((voice) => norm(voice.lang).startsWith(`${base}-`)) ??
    voices.find((voice) => norm(voice.lang) === base) ??
    voices.find((voice) => norm(voice.lang).startsWith(base))
  );
}

/**
 * Speak `text` aloud in the given locale (e.g. "te-IN"). Cancels any ongoing
 * speech first. Calls `onEnd` when the utterance finishes (or immediately when
 * speech synthesis is unavailable).
 */
export function speak(text: string, locale: string, onEnd?: () => void): void {
  if (!isSpeechSynthesisSupported()) {
    onEnd?.();
    return;
  }
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 0.95;
  const voice = pickVoice(locale);
  if (voice) utterance.voice = voice;
  if (onEnd) {
    utterance.onend = () => onEnd();
    utterance.onerror = () => onEnd();
  }
  window.speechSynthesis.speak(utterance);
}

/** Stop any ongoing speech. */
export function stopSpeaking(): void {
  if (isSpeechSynthesisSupported()) window.speechSynthesis.cancel();
}

/* ------------------------------------------------- spoken-reply preference */

/**
 * Whether the app may speak questions/answers automatically. Explicit Listen
 * buttons always work regardless — this only controls automatic speech in the
 * Talk conversation. Defaults to on for first-time users.
 */
const REPLIES_KEY = "krishimitra.voiceReplies";

export function areVoiceRepliesEnabled(): boolean {
  if (typeof window === "undefined") return true;
  return window.localStorage.getItem(REPLIES_KEY) !== "off";
}

export function setVoiceRepliesEnabled(enabled: boolean): void {
  try {
    window.localStorage.setItem(REPLIES_KEY, enabled ? "on" : "off");
  } catch {
    // Private-mode browsers can block storage; the in-memory value still works.
  }
}
