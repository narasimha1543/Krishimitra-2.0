/**
 * Listen button — reads result text aloud in the farmer's language.
 *
 * Never automatic: speech only plays after an explicit tap, and the same
 * button stops playback. Hidden entirely on browsers without speech
 * synthesis so screens stay clean.
 */
import { useEffect, useState } from "react";
import { Square, Volume2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { isSpeechSynthesisSupported, speak, stopSpeaking } from "@/lib/voice/speech";

export function ListenButton({ text, className = "" }: { text: string; className?: string }) {
  const { t, speechLocale } = useI18n();
  const [supported, setSupported] = useState(false);
  const [speaking, setSpeaking] = useState(false);

  useEffect(() => {
    setSupported(isSpeechSynthesisSupported());
    return () => stopSpeaking();
  }, []);

  if (!supported) return null;

  function toggle() {
    if (speaking) {
      stopSpeaking();
      setSpeaking(false);
      return;
    }
    speak(text, speechLocale, () => setSpeaking(false));
    setSpeaking(true);
  }

  return (
    <Button
      type="button"
      variant="secondary"
      onClick={toggle}
      className={`min-h-11 ${className}`}
      aria-label={speaking ? t("stop") : t("listen")}
    >
      {speaking ? (
        <Square className="size-4" aria-hidden="true" />
      ) : (
        <Volume2 className="size-4" aria-hidden="true" />
      )}
      {speaking ? t("stop") : t("listen")}
    </Button>
  );
}
