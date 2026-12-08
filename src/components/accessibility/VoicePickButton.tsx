/**
 * Small microphone button that fills a form control from speech.
 *
 * An ADDITIONAL input next to the existing select/number/text control — the
 * keyboard control is never removed. The transcript is matched to a machine
 * value (crop id, water level, number…) by `kind`; unmatched speech gets a
 * friendly spoken-language message, never technical errors.
 */
import { useEffect } from "react";
import { Mic } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { useVoiceInput } from "@/hooks/useVoiceInput";
import {
  matchCropId,
  matchSoilType,
  matchStage,
  matchWaterLevel,
  parseNumber,
} from "@/lib/voice/intents";
import { isOnline } from "@/lib/voice/speech";

export type PickKind = "crop" | "number" | "water" | "soil" | "stage";

/** Match a transcript to a machine value for the given control kind. */
export function pickValue(kind: PickKind, transcript: string): string | null {
  switch (kind) {
    case "crop":
      return matchCropId(transcript);
    case "number": {
      const value = parseNumber(transcript);
      return value !== null && value > 0 ? String(value) : null;
    }
    case "water":
      return matchWaterLevel(transcript);
    case "soil":
      return matchSoilType(transcript);
    case "stage":
      return matchStage(transcript);
  }
}

export function VoicePickButton({
  kind,
  onPick,
  label,
}: {
  kind: PickKind;
  onPick: (value: string) => void;
  /** Accessible label; defaults to the generic "speak now". */
  label?: string;
}) {
  const { t, m, speechLocale } = useI18n();
  const voice = useVoiceInput(speechLocale);

  // Hand the final transcript to the caller once listening finishes.
  useEffect(() => {
    if (voice.listening || !voice.transcript) return;
    const value = pickValue(kind, voice.transcript);
    if (value) onPick(value);
    else toast.error(t("talkICantUnderstand"));
    voice.reset();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [voice.listening, voice.transcript]);

  // Friendly errors only — never technical messages.
  useEffect(() => {
    if (voice.error) toast.error(m(voice.error));
  }, [voice.error, m]);

  if (!voice.supported) return null;

  function handleClick() {
    if (voice.listening) {
      voice.stop();
      return;
    }
    if (!isOnline()) {
      toast.error(t("noInternet"));
      return;
    }
    voice.start();
  }

  return (
    <Button
      type="button"
      variant={voice.listening ? "destructive" : "outline"}
      size="icon"
      onClick={handleClick}
      aria-label={label ?? t("speakNow")}
      title={label ?? t("speakNow")}
      className="size-11 shrink-0 rounded-full"
    >
      <Mic className={voice.listening ? "size-4 animate-pulse" : "size-4"} aria-hidden="true" />
    </Button>
  );
}
