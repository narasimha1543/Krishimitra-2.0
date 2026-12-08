import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Field, NativeSelect, StatTile, rupees } from "@/components/agri/Field";
import { VisualSelect } from "@/components/agri/VisualSelect";
import { ListenButton } from "@/components/accessibility/ListenButton";
import { VoicePickButton } from "@/components/accessibility/VoicePickButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useI18n } from "@/lib/i18n";
import { CROPS, GROWTH_STAGES, SOIL_TYPES, cropOptionLabel } from "@/lib/agri/crops";
import { calculateFertilizer, type FertilizerResult } from "@/lib/agri/fertilizer";
import { saveReport } from "@/lib/krishi.functions";
import { useFarmSnapshot } from "@/hooks/useFarmSnapshot";
import { latestCropId } from "@/hooks/useFarmSnapshot";
import { friendlyError } from "@/lib/errors";
import { normalizeCropId } from "@/lib/agri/crop-id";

export const Route = createFileRoute("/_authenticated/fertilizer")({
  head: () => ({
    meta: [
      { title: "Fertilizer Calculator | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Work out exact urea, DAP, potash and compost quantities and cost for your crop, soil and growth stage.",
      },
      { property: "og:title", content: "Fertilizer Calculator | KrishiMitra AI" },
      {
        property: "og:description",
        content: "Per-acre fertiliser doses with cost and an application schedule.",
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

  const [cropId, setCropId] = useState("rice");
  const [area, setArea] = useState("2");
  const [soilType, setSoilType] = useState("black");
  const [stage, setStage] = useState("sowing");
  const [prevUrea, setPrevUrea] = useState("0");
  const [prevDap, setPrevDap] = useState("0");
  const [prevMop, setPrevMop] = useState("0");
  const [useOrganic, setUseOrganic] = useState(true);
  const [result, setResult] = useState<FertilizerResult | null>(null);
  const [saving, setSaving] = useState(false);

  // Prefill: crop + soil + area from the farmer's records.
  const { farms, history } = useFarmSnapshot();
  const [prefilled, setPrefilled] = useState(false);
  useEffect(() => {
    if (prefilled || !farms || !history) return;
    setPrefilled(true);
    const crop = latestCropId(farms, history, normalizeCropId);
    if (crop) setCropId(crop);
    const farm = farms[0];
    if (farm) {
      if (farm.area_acres > 0) setArea(String(farm.area_acres));
      if (farm.soil_type) setSoilType(farm.soil_type);
    }
  }, [prefilled, farms, history]);

  function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    try {
      setResult(
        calculateFertilizer({
          cropId,
          areaAcres: Number(area),
          soilType: soilType as never,
          stage: stage as never,
          previousUreaKg: Number(prevUrea) || 0,
          previousDapKg: Number(prevDap) || 0,
          previousMopKg: Number(prevMop) || 0,
          useOrganic,
        }),
      );
    } catch (error) {
      toast.error(friendlyError(error, m, t("errorGeneric")));
    }
  }

  async function handleSave() {
    if (!result) return;
    setSaving(true);
    try {
      await save({
        data: {
          module: "fertilizer",
          title: `${result.cropName} — ${o(result.stage)} (${t("acresUnit", [result.areaAcres])})`,
          input: { cropId, area: Number(area), soilType, stage, useOrganic },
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
    <AppShell title={t("fertilizer")} description={t("fertilizerDesc")}>
      <form
        onSubmit={handleSubmit}
        className="surface-card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <Field label={t("crop")} htmlFor="cropId">
          <div className="flex items-center gap-2">
            <NativeSelect id="cropId" value={cropId} onChange={setCropId}>
              {CROPS.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {cropOptionLabel(crop, language)}
                </option>
              ))}
            </NativeSelect>
            <VoicePickButton kind="crop" onPick={setCropId} label={t("crop")} />
          </div>
        </Field>
        <Field label={t("area")} htmlFor="area">
          <div className="flex items-center gap-2">
            <Input
              id="area"
              type="number"
              min="0.1"
              step="0.1"
              value={area}
              onChange={(e) => setArea(e.target.value)}
            />
            <VoicePickButton kind="number" onPick={setArea} label={t("area")} />
          </div>
        </Field>
        <Field label={t("soilType")}>
          <VisualSelect
            value={soilType}
            onChange={setSoilType}
            ariaLabel={t("soilType")}
            options={SOIL_TYPES.map((soil) => ({ value: soil, label: o(soil) }))}
          />
        </Field>
        <Field label={t("growthStage")}>
          <VisualSelect
            value={stage}
            onChange={setStage}
            ariaLabel={t("growthStage")}
            options={GROWTH_STAGES.map((value) => ({ value, label: o(value) }))}
          />
        </Field>
        <Field label={t("prevUrea")} htmlFor="prevUrea">
          <Input
            id="prevUrea"
            type="number"
            min="0"
            value={prevUrea}
            onChange={(e) => setPrevUrea(e.target.value)}
          />
        </Field>
        <Field label={t("prevDap")} htmlFor="prevDap">
          <Input
            id="prevDap"
            type="number"
            min="0"
            value={prevDap}
            onChange={(e) => setPrevDap(e.target.value)}
          />
        </Field>
        <Field label={t("prevMop")} htmlFor="prevMop">
          <Input
            id="prevMop"
            type="number"
            min="0"
            value={prevMop}
            onChange={(e) => setPrevMop(e.target.value)}
          />
        </Field>
        <div className="flex items-center gap-3 pt-6">
          <Switch id="organic" checked={useOrganic} onCheckedChange={setUseOrganic} />
          <Label htmlFor="organic" className="text-sm">
            {t("includeCompost")}
          </Label>
        </div>
        <div className="sm:col-span-2 lg:col-span-4">
          <Button type="submit" size="xl" className="w-full sm:w-auto">
            {t("calculate")}
          </Button>
        </div>
      </form>

      {result ? (
        <div className="mt-6 space-y-4">
          <div className="grid gap-3 sm:grid-cols-4">
            <StatTile label="N (kg)" value={String(result.demand.n)} hint={t("seasonDemand")} />
            <StatTile label="P (kg)" value={String(result.demand.p)} hint={t("seasonDemand")} />
            <StatTile label="K (kg)" value={String(result.demand.k)} hint={t("seasonDemand")} />
            <StatTile label={t("totalCost")} value={rupees(result.totalCost)} />
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {result.lines.map((line) => (
              <div key={line.key} className="surface-card p-4">
                <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                  📦 {t("quantity")}
                </p>
                <p className="font-display text-xl font-bold text-foreground">
                  {line.quantityKg} kg
                </p>
                <p className="text-sm font-medium text-foreground">
                  {m(line.label.key, line.label.args)}
                </p>
                <p className="text-xs text-muted-foreground">{rupees(line.cost)}</p>
                <p className="mt-2 text-xs text-muted-foreground">
                  🌱 {m(line.note.key, line.note.args)}
                </p>
              </div>
            ))}
          </div>

          <div className="surface-card overflow-x-auto p-5">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wide text-muted-foreground">
                  <th className="pb-2">{t("product")}</th>
                  <th className="pb-2">{t("quantity")}</th>
                  <th className="pb-2">{t("cost")}</th>
                  <th className="pb-2">{t("note")}</th>
                </tr>
              </thead>
              <tbody>
                {result.lines.map((line) => (
                  <tr key={line.key} className="border-t border-border/60">
                    <td className="py-2 font-medium text-foreground">
                      {m(line.label.key, line.label.args)}
                    </td>
                    <td className="py-2">{line.quantityKg} kg</td>
                    <td className="py-2">{rupees(line.cost)}</td>
                    <td className="py-2 text-muted-foreground">
                      {m(line.note.key, line.note.args)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="surface-card p-5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-display text-lg font-semibold">{t("applicationSchedule")}</h3>
                <ListenButton
                  text={[
                    `${t("totalCost")}: ${rupees(result.totalCost)}`,
                    ...result.lines.map(
                      (line) => `${m(line.label.key, line.label.args)}: ${line.quantityKg} kg`,
                    ),
                  ].join(". ")}
                />
              </div>
              <ul className="mt-2 space-y-3 text-sm">
                {result.schedule.map((step) => (
                  <li key={step.when.key} className="flex items-start gap-2">
                    <span className="shrink-0" aria-hidden="true">
                      📅
                    </span>
                    <span>
                      <span className="block font-medium text-foreground">
                        {m(step.when.key, step.when.args)}
                      </span>
                      <span className="block text-muted-foreground">
                        🌱 {m(step.what.key, step.what.args)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="surface-card p-5">
              <h3 className="font-display text-lg font-semibold">{t("advice")}</h3>
              <ul className="mt-2 list-disc space-y-1 pl-5 text-sm text-muted-foreground">
                {result.advice.map((item) => (
                  <li key={item.key}>{m(item.key, item.args)}</li>
                ))}
              </ul>
            </div>
          </div>

          <Button variant="secondary" onClick={handleSave} disabled={saving}>
            {t("saveReport")}
          </Button>
        </div>
      ) : null}
    </AppShell>
  );
}
