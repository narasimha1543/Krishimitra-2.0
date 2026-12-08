/**
 * Prominent "Talk to KrishiMitra" action for the home screens.
 *
 * The whole card is one large tap target that opens the voice-first
 * conversation, which routes spoken answers into the existing advisory
 * modules.
 */
import { Link } from "@tanstack/react-router";
import { Mic } from "lucide-react";
import { useI18n } from "@/lib/i18n";

export function TalkToKrishiMitra({ className = "" }: { className?: string }) {
  const { t } = useI18n();
  return (
    <Link
      to="/talk"
      aria-label={`${t("talkTitle")} — ${t("talkSubtitle")}`}
      className={`surface-card group flex flex-col items-center gap-3 px-6 py-8 text-center shadow-soft transition-shadow hover:shadow-lift focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${className}`}
    >
      <span className="gradient-field relative flex size-24 items-center justify-center rounded-full text-primary-foreground shadow-soft transition-transform group-active:scale-95 sm:size-28">
        <span
          className="absolute -inset-2 animate-pulse rounded-full border-2 border-primary/30"
          aria-hidden="true"
        />
        <Mic className="size-10 sm:size-12" aria-hidden="true" />
      </span>
      <span className="font-display text-2xl font-bold text-foreground sm:text-3xl">
        {t("talkTitle")}
      </span>
      <span className="rounded-full bg-secondary px-4 py-1.5 text-sm font-semibold text-secondary-foreground">
        {t("talkSubtitle")}
      </span>
      <span className="max-w-sm text-sm text-muted-foreground">{t("talkHint")}</span>
    </Link>
  );
}
