/**
 * Reusable voice/listen button for the upcoming voice features.
 *
 * Encapsulates the three states a farmer can be in — voice unsupported
 * (type instead), listening (tap to stop) and idle (tap to speak) — with
 * large touch targets and translated labels.
 */
import { Mic, MicOff, Square } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

export function VoiceButton({
  supported,
  listening,
  onStart,
  onStop,
  label,
  stopLabel,
  className = "",
}: {
  supported: boolean;
  listening: boolean;
  onStart: () => void;
  onStop: () => void;
  /** Override for the idle label (defaults to "Speak now"). */
  label?: string;
  /** Override for the listening label (defaults to "Stop"). */
  stopLabel?: string;
  /** Extra classes (e.g. full width for a large action tile). */
  className?: string;
}) {
  const { t } = useI18n();

  if (!supported) {
    return (
      <p className="flex min-h-11 items-center gap-2 text-sm text-muted-foreground">
        <MicOff className="size-4" aria-hidden="true" />
        {t("orType")}
      </p>
    );
  }

  if (listening) {
    return (
      <Button type="button" variant="destructive" size="lg" onClick={onStop} className={className}>
        <Square aria-hidden="true" />
        {stopLabel ?? t("stop")}
      </Button>
    );
  }

  return (
    <Button type="button" size="lg" onClick={onStart} className={className}>
      <Mic aria-hidden="true" />
      {label ?? t("speakNow")}
    </Button>
  );
}
