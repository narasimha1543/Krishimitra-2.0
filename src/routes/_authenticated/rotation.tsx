import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Field, StatTile, rupees } from "@/components/agri/Field";
import { VisualSelect } from "@/components/agri/VisualSelect";
import { ListenButton } from "@/components/accessibility/ListenButton";
import { VoicePickButton } from "@/components/accessibility/VoicePickButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import type { Msg } from "@/lib/agri/message";
import { CROPS, SEASONS, SOIL_TYPES, WATER_LEVELS, cropLabel } from "@/lib/agri/crops";
import { optionEmoji } from "@/lib/agri/emoji";
import { taskEmoji } from "@/lib/agri/visuals";
import { generateCalendar } from "@/lib/agri/calendar";
import {
  recommendRotation,
  type RotationResult,
  type RotationSuggestion,
} from "@/lib/agri/rotation";
import { saveReport } from "@/lib/krishi.functions";
import { latestCropId, useFarmSnapshot } from "@/hooks/useFarmSnapshot";
import { normalizeCropId } from "@/lib/agri/crop-id";

export const Route = createFileRoute("/_authenticated/rotation")({
  head: () => ({
    meta: [
      { title: "Crop Rotation Advisor | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Get the best next crop for your field based on soil, season, water and your last two crops.",
      },
      { property: "og:title", content: "Crop Rotation Advisor | KrishiMitra AI" },
      {
        property: "og:description",
        content: "Soil-aware crop rotation advice with profit estimates for Indian smallholders.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const { t, o, m, language } = useI18n();
  const save = useServerFn(saveReport);

  const [currentCrop, setCurrentCrop] = useState("rice");
  const [previousCrop, setPreviousCrop] = useState("maize");
  const [soilType, setSoilType] = useState("black");
  const [season, setSeason] = useState("rabi");
  const [water, setWater] = useState("medium");
  const [area, setArea] = useState("2");
  const [location, setLocation] = useState("");
  const [result, setResult] = useState<RotationResult | null>(null);
  const [saving, setSaving] = useState(false);

  // Prefill from the farmer's records: latest history entry → current crop,
  // the one before it → previous crop; first farm supplies soil/water/area.
  const { farms, history } = useFarmSnapshot();
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (prefilled || !farms || !history) return;
    setPrefilled(true);
    const current = latestCropId(farms, history, normalizeCropId);
    if (current) setCurrentCrop(current);
    const previousHistory = history.find((row) => normalizeCropId(row.crop) !== current);
    if (previousHistory) setPreviousCrop(normalizeCropId(previousHistory.crop));
    const farm = farms[0];
    if (farm) {
      setArea(String(farm.area_acres));
      if (farm.soil_type) setSoilType(farm.soil_type);
      if (farm.water_availability) setWater(farm.water_availability);
      if (farm.location) setLocation(farm.location);
    }
  }, [prefilled, farms, history]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    const acres = Number(area);
    if (!(acres > 0)) {
      toast.error(t("required"));
      return;
    }
    try {
      setResult(
        recommendRotation({
          currentCrop,
          previousCrop,
          soilType: soilType as never,
          season: season as never,
          water: water as never,
          areaAcres: acres,
        }),
      );
    } catch {
      toast.error(t("errorGeneric"));
    }
  }

  async function handleSave() {
    if (!result) return;
    setSaving(true);
    try {
      await save({
        data: {
          module: "rotation",
          title: `${t("recommendedCrop")}: ${result.top.cropName}`,
          input: {
            currentCrop,
            previousCrop,
            soilType,
            season,
            water,
            area: Number(area),
            location,
          },
          output: result as unknown as Record<string, unknown>,
        },
      });
      toast.success(t("saved"));
    } catch {
      toast.error(t("errorGeneric"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <AppShell title={t("rotation")} description={t("rotationDesc")}>
      <form
        onSubmit={handleSubmit}
        className="surface-card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3"
      >
        <Field label={t("currentCrop")}>
          <VisualSelect
            value={currentCrop}
            onChange={setCurrentCrop}
            ariaLabel={t("currentCrop")}
            options={CROPS.map((crop) => ({ value: crop.id, label: cropLabel(crop, language) }))}
            trailing={
              <VoicePickButton kind="crop" onPick={setCurrentCrop} label={t("currentCrop")} />
            }
          />
        </Field>
        <Field label={t("previousCrop")}>
          <VisualSelect
            value={previousCrop}
            onChange={setPreviousCrop}
            ariaLabel={t("previousCrop")}
            options={CROPS.map((crop) => ({ value: crop.id, label: cropLabel(crop, language) }))}
            trailing={
              <VoicePickButton kind="crop" onPick={setPreviousCrop} label={t("previousCrop")} />
            }
          />
        </Field>
        <Field label={t("soilType")}>
          <VisualSelect
            value={soilType}
            onChange={setSoilType}
            ariaLabel={t("soilType")}
            options={SOIL_TYPES.map((soil) => ({ value: soil, label: o(soil) }))}
            trailing={<VoicePickButton kind="soil" onPick={setSoilType} label={t("soilType")} />}
          />
        </Field>
        <Field label={t("season")}>
          <VisualSelect
            value={season}
            onChange={setSeason}
            ariaLabel={t("season")}
            options={SEASONS.map((value) => ({ value, label: o(value) }))}
          />
        </Field>
        <Field label={t("water")}>
          <VisualSelect
            value={water}
            onChange={setWater}
            ariaLabel={t("water")}
            options={WATER_LEVELS.map((value) => ({ value, label: o(value) }))}
            trailing={<VoicePickButton kind="water" onPick={setWater} label={t("water")} />}
          />
        </Field>
        <Field label={t("area")} htmlFor="area">
          <div className="flex items-center gap-2">
            <Input
              id="area"
              type="number"
              min="0.1"
              step="0.1"
              value={area}
              onChange={(event) => setArea(event.target.value)}
            />
            <VoicePickButton kind="number" onPick={setArea} label={t("area")} />
          </div>
        </Field>
        <Field label={t("location")} htmlFor="location">
          <Input
            id="location"
            value={location}
            maxLength={120}
            onChange={(event) => setLocation(event.target.value)}
          />
        </Field>
        <div className="sm:col-span-2 lg:col-span-3">
          <Button type="submit" size="xl" className="w-full sm:w-auto">
            {t("getAdvice")}
          </Button>
        </div>
      </form>

      {result ? (
        <div className="mt-6 space-y-4">
          <div className="surface-card p-5">
            <div className="flex items-center gap-4">
              <span
                className="gradient-field flex size-16 shrink-0 items-center justify-center rounded-2xl text-3xl"
                aria-hidden="true"
              >
                {optionEmoji(result.top.cropId)}
              </span>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  {t("recommendedCrop")}
                </p>
                <h2 className="font-display text-2xl font-bold text-foreground">
                  {result.top.cropName}
                </h2>
              </div>
            </div>
            <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              📈 {t("expectedBenefits")}
            </p>
            <div className="mt-4 grid gap-3 sm:grid-cols-3">
              <StatTile label={t("confidence")} value={`${result.top.match}%`} />
              <StatTile label={t("estimatedProfit")} value={rupees(result.top.estimatedProfit)} />
              <StatTile label={t("crop")} value={t("daysUnit", [result.top.durationDays])} />
            </div>
            <p className="mt-4 text-sm text-muted-foreground">
              {m(result.soilNote.key, result.soilNote.args)}
            </p>
            <Reasons title={t("why")} items={result.top.reasons} tone="good" />
            <Reasons title={t("watchOut")} items={result.top.warnings} tone="warn" />
            {cultivationSteps(result.top.cropId).length > 0 ? (
              <div className="mt-4">
                <p className="text-sm font-semibold text-foreground">
                  🌾 {t("cultivationGuidance")}
                </p>
                <ol className="mt-2 space-y-1.5 text-sm text-muted-foreground">
                  {cultivationSteps(result.top.cropId).map((step) => (
                    <li key={step.task} className="flex items-start gap-2">
                      <span className="shrink-0" aria-hidden="true">
                        {taskEmoji(step.task)}
                      </span>
                      <span>
                        <span className="font-medium text-foreground">{t(step.task)}</span> —{" "}
                        {t(step.notes)}
                      </span>
                    </li>
                  ))}
                </ol>
              </div>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button variant="secondary" onClick={handleSave} disabled={saving}>
                {t("saveReport")}
              </Button>
              <ListenButton
                text={[
                  `${t("recommendedCrop")}: ${result.top.cropName}`,
                  `${t("estimatedProfit")}: ${rupees(result.top.estimatedProfit)}`,
                  `${t("duration")}: ${t("daysUnit", [result.top.durationDays])}`,
                  `${t("why")}: ${result.top.reasons
                    .slice(0, 3)
                    .map((reason) => m(reason.key, reason.args))
                    .join(". ")}`,
                ].join(". ")}
              />
            </div>
          </div>

          <div>
            <h3 className="mb-2 font-display text-lg font-semibold">{t("alternatives")}</h3>
            <div className="grid gap-3 sm:grid-cols-3">
              {result.alternatives.map((option: RotationSuggestion) => (
                <div key={option.cropId} className="surface-card p-4">
                  <p className="font-semibold text-foreground">{option.cropName}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("confidence")}: {option.match}% · {rupees(option.estimatedProfit)}
                  </p>
                  <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-muted-foreground">
                    {option.reasons.slice(0, 2).map((reason) => (
                      <li key={reason.key}>{m(reason.key, reason.args)}</li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}

/**
 * First cultivation steps for the recommended crop, reusing the EXISTING
 * calendar generator so the guidance matches the crop calendar exactly.
 */
function cultivationSteps(cropId: string) {
  try {
    return generateCalendar(cropId, new Date().toISOString().slice(0, 10)).slice(0, 4);
  } catch {
    return [];
  }
}

function Reasons({ title, items, tone }: { title: string; items: Msg[]; tone: "good" | "warn" }) {
  const { m } = useI18n();
  if (items.length === 0) return null;
  return (
    <div className="mt-4">
      <p className="text-sm font-semibold text-foreground">{title}</p>
      <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        {items.map((item) => (
          <li key={item.key} className={tone === "warn" ? "text-destructive/90" : undefined}>
            {m(item.key, item.args)}
          </li>
        ))}
      </ul>
    </div>
  );
}
