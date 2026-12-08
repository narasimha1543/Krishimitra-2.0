/**
 * Market Prices — visual reference rates.
 *
 * NOTE: the app has no live mandi API. Prices come from the existing
 * agronomic knowledge base (CROPS.pricePerQuintal) that already powers the
 * rotation profit estimates, and the page states clearly that they are
 * planning references, not live market rates.
 */
import { createFileRoute } from "@tanstack/react-router";
import { Info } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { ListenButton } from "@/components/accessibility/ListenButton";
import { rupees } from "@/components/agri/Field";
import { useI18n } from "@/lib/i18n";
import { CROPS, cropLabel } from "@/lib/agri/crops";
import { optionEmoji } from "@/lib/agri/emoji";

export const Route = createFileRoute("/_authenticated/market")({
  head: () => ({
    meta: [
      { title: "Market Prices | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Planning reference prices per quintal for common Indian crops, with spoken prices in Telugu, Hindi and English.",
      },
      { property: "og:title", content: "Market Prices | KrishiMitra AI" },
      {
        property: "og:description",
        content: "Reference crop prices per quintal with a Listen button in your language.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const { t, language } = useI18n();

  return (
    <AppShell title={t("market")} description={t("marketDesc")}>
      <div className="surface-card mb-6 flex items-start gap-3 p-4">
        <Info className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm text-muted-foreground">{t("marketReferenceNote")}</p>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {CROPS.map((crop) => {
          const label = cropLabel(crop, language);
          return (
            <div key={crop.id} className="surface-card flex items-center gap-3 p-4">
              <span className="text-3xl leading-none" aria-hidden="true">
                {optionEmoji(crop.id)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold text-foreground">{label}</p>
                <p className="font-display text-xl font-bold text-foreground">
                  {rupees(crop.pricePerQuintal)}
                </p>
                <p className="text-xs text-muted-foreground">{t("perQuintal")}</p>
              </div>
              <ListenButton
                className="px-3"
                text={`${label}: ${rupees(crop.pricePerQuintal)} ${t("perQuintal")}`}
              />
            </div>
          );
        })}
      </div>
    </AppShell>
  );
}
