import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { Field, NativeSelect } from "@/components/agri/Field";
import { VisualSelect } from "@/components/agri/VisualSelect";
import { VoicePickButton } from "@/components/accessibility/VoicePickButton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { LANGUAGES, useI18n, type LanguageCode } from "@/lib/i18n";
import { CROPS, SEASONS, SOIL_TYPES, WATER_LEVELS, cropOptionLabel } from "@/lib/agri/crops";
import { normalizeCropId } from "@/lib/agri/crop-id";
import { friendlyError } from "@/lib/errors";
import {
  addFarm,
  addHistory,
  deleteFarm,
  deleteHistory,
  getProfile,
  listFarms,
  listHistory,
  saveProfile,
} from "@/lib/krishi.functions";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({
    meta: [
      { title: "My Profile & Farms | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Manage your farmer profile, farm plots and past crop history so every recommendation fits your land.",
      },
      { property: "og:title", content: "My Profile & Farms | KrishiMitra AI" },
      { property: "og:description", content: "Your details, farm plots and crop history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const { t, o, m, language, setLanguage } = useI18n();
  const queryClient = useQueryClient();

  const fetchProfile = useServerFn(getProfile);
  const persistProfile = useServerFn(saveProfile);
  const fetchFarms = useServerFn(listFarms);
  const createFarm = useServerFn(addFarm);
  const removeFarm = useServerFn(deleteFarm);
  const fetchHistory = useServerFn(listHistory);
  const createHistory = useServerFn(addHistory);
  const removeHistory = useServerFn(deleteHistory);

  const profileQuery = useQuery({ queryKey: ["profile"], queryFn: () => fetchProfile() });
  const farmsQuery = useQuery({ queryKey: ["farms"], queryFn: () => fetchFarms() });
  const historyQuery = useQuery({ queryKey: ["history"], queryFn: () => fetchHistory() });

  const [fullName, setFullName] = useState("");
  const [village, setVillage] = useState("");
  const [phone, setPhone] = useState("");

  useEffect(() => {
    const profile = profileQuery.data;
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setVillage(profile.village ?? "");
    setPhone(profile.phone ?? "");
    if (profile.language === "en" || profile.language === "hi" || profile.language === "te") {
      setLanguage(profile.language);
    }
  }, [profileQuery.data, setLanguage]);

  const saveProfileMutation = useMutation({
    mutationFn: () => persistProfile({ data: { full_name: fullName, village, phone, language } }),
    onSuccess: () => {
      toast.success(t("saved"));
      void queryClient.invalidateQueries({ queryKey: ["profile"] });
    },
    onError: () => toast.error(t("errorGeneric")),
  });

  /* ---------------------------------------------------------------- farms */
  const [farmName, setFarmName] = useState("");
  const [farmArea, setFarmArea] = useState("1");
  const [farmSoil, setFarmSoil] = useState("black");
  const [farmCrop, setFarmCrop] = useState("");
  const [farmLocation, setFarmLocation] = useState("");
  const [farmWater, setFarmWater] = useState("medium");

  const addFarmMutation = useMutation({
    mutationFn: () =>
      createFarm({
        data: {
          name: farmName.trim(),
          area_acres: Number(farmArea),
          soil_type: farmSoil as never,
          current_crop: farmCrop,
          location: farmLocation,
          water_availability: farmWater as never,
        },
      }),
    onSuccess: () => {
      setFarmName("");
      toast.success(t("saved"));
      void queryClient.invalidateQueries({ queryKey: ["farms"] });
    },
    onError: (error) => toast.error(friendlyError(error, m, t("errorGeneric"))),
  });

  const deleteFarmMutation = useMutation({
    mutationFn: (id: string) => removeFarm({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["farms"] }),
    onError: () => toast.error(t("errorGeneric")),
  });

  /* -------------------------------------------------------------- history */
  const [histCrop, setHistCrop] = useState("rice");
  const [histSeason, setHistSeason] = useState("kharif");
  const [histYear, setHistYear] = useState(String(new Date().getFullYear()));
  const [histYield, setHistYield] = useState("");
  const [histDisease, setHistDisease] = useState("");
  const [histFertilizer, setHistFertilizer] = useState("");

  const addHistoryMutation = useMutation({
    mutationFn: () =>
      createHistory({
        data: {
          crop: normalizeCropId(histCrop),
          season: histSeason as never,
          year: Number(histYear),
          yield_quintals: histYield === "" ? null : Number(histYield),
          disease: histDisease,
          fertilizer: histFertilizer,
        },
      }),
    onSuccess: () => {
      toast.success(t("saved"));
      void queryClient.invalidateQueries({ queryKey: ["history"] });
    },
    onError: (error) => toast.error(friendlyError(error, m, t("errorGeneric"))),
  });

  const deleteHistoryMutation = useMutation({
    mutationFn: (id: string) => removeHistory({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["history"] }),
    onError: () => toast.error(t("errorGeneric")),
  });

  return (
    <AppShell title={t("profile")} description={t("profileDesc")}>
      <section className="surface-card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-4">
        <Field label={t("fullName")} htmlFor="fullName">
          <Input
            id="fullName"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            maxLength={120}
          />
        </Field>
        <Field label={t("village")} htmlFor="village">
          <Input
            id="village"
            value={village}
            onChange={(e) => setVillage(e.target.value)}
            maxLength={120}
          />
        </Field>
        <Field label={t("phone")} htmlFor="phone">
          <Input
            id="phone"
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            maxLength={20}
          />
        </Field>
        <Field label={t("language")} htmlFor="language">
          <NativeSelect
            id="language"
            value={language}
            onChange={(value) => setLanguage(value as LanguageCode)}
          >
            {LANGUAGES.map((item) => (
              <option key={item.code} value={item.code}>
                {item.native}
              </option>
            ))}
          </NativeSelect>
        </Field>
        <div className="sm:col-span-2 lg:col-span-4">
          <Button
            onClick={() => saveProfileMutation.mutate()}
            disabled={saveProfileMutation.isPending}
          >
            {t("save")}
          </Button>
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-semibold">{t("myFarms")}</h2>
        <div className="surface-card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t("farmName")} htmlFor="farmName">
            <Input id="farmName" value={farmName} onChange={(e) => setFarmName(e.target.value)} />
          </Field>
          <Field label={t("area")} htmlFor="farmArea">
            <div className="flex items-center gap-2">
              <Input
                id="farmArea"
                type="number"
                min="0.1"
                step="0.1"
                value={farmArea}
                onChange={(e) => setFarmArea(e.target.value)}
              />
              <VoicePickButton kind="number" onPick={setFarmArea} label={t("area")} />
            </div>
          </Field>
          <Field label={t("soilType")}>
            <VisualSelect
              value={farmSoil}
              onChange={setFarmSoil}
              ariaLabel={t("soilType")}
              options={SOIL_TYPES.map((soil) => ({ value: soil, label: o(soil) }))}
              trailing={<VoicePickButton kind="soil" onPick={setFarmSoil} label={t("soilType")} />}
            />
          </Field>
          <Field label={t("currentCrop")} htmlFor="farmCrop">
            <Input id="farmCrop" value={farmCrop} onChange={(e) => setFarmCrop(e.target.value)} />
          </Field>
          <Field label={t("location")} htmlFor="farmLocation">
            <Input
              id="farmLocation"
              value={farmLocation}
              onChange={(e) => setFarmLocation(e.target.value)}
            />
          </Field>
          <Field label={t("water")}>
            <VisualSelect
              value={farmWater}
              onChange={setFarmWater}
              ariaLabel={t("water")}
              options={WATER_LEVELS.map((value) => ({ value, label: o(value) }))}
              trailing={<VoicePickButton kind="water" onPick={setFarmWater} label={t("water")} />}
            />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Button
              onClick={() => {
                if (farmName.trim() === "") {
                  toast.error(t("required"));
                  return;
                }
                addFarmMutation.mutate();
              }}
              disabled={addFarmMutation.isPending}
            >
              {t("addFarm")}
            </Button>
          </div>
        </div>

        <ul className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {(farmsQuery.data ?? []).map((farm) => (
            <li key={farm.id} className="surface-card p-4">
              <p className="font-semibold text-foreground">{farm.name}</p>
              <p className="text-xs text-muted-foreground">
                {t("acresUnit", [farm.area_acres])} · {o(farm.soil_type)} ·{" "}
                {o(farm.water_availability)}
              </p>
              {farm.current_crop ? (
                <p className="text-xs text-muted-foreground">
                  {t("currentCrop")}: {farm.current_crop}
                </p>
              ) : null}
              <Button
                className="mt-2"
                size="sm"
                variant="ghost"
                onClick={() => deleteFarmMutation.mutate(farm.id)}
              >
                {t("delete")}
              </Button>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-semibold">{t("cropHistory")}</h2>
        <div className="surface-card grid gap-4 p-5 sm:grid-cols-2 lg:grid-cols-3">
          <Field label={t("crop")} htmlFor="histCrop">
            <NativeSelect id="histCrop" value={histCrop} onChange={setHistCrop}>
              {CROPS.map((crop) => (
                <option key={crop.id} value={crop.id}>
                  {cropOptionLabel(crop, language)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("season")} htmlFor="histSeason">
            <NativeSelect id="histSeason" value={histSeason} onChange={setHistSeason}>
              {SEASONS.map((value) => (
                <option key={value} value={value}>
                  {o(value)}
                </option>
              ))}
            </NativeSelect>
          </Field>
          <Field label={t("year")} htmlFor="histYear">
            <Input
              id="histYear"
              type="number"
              value={histYear}
              onChange={(e) => setHistYear(e.target.value)}
            />
          </Field>
          <Field label={t("yieldQuintals")} htmlFor="histYield">
            <Input
              id="histYield"
              type="number"
              min="0"
              value={histYield}
              onChange={(e) => setHistYield(e.target.value)}
            />
          </Field>
          <Field label={t("diseaseSeen")} htmlFor="histDisease">
            <Input
              id="histDisease"
              value={histDisease}
              onChange={(e) => setHistDisease(e.target.value)}
            />
          </Field>
          <Field label={t("fertilizerUsed")} htmlFor="histFertilizer">
            <Input
              id="histFertilizer"
              value={histFertilizer}
              onChange={(e) => setHistFertilizer(e.target.value)}
            />
          </Field>
          <div className="sm:col-span-2 lg:col-span-3">
            <Button
              onClick={() => addHistoryMutation.mutate()}
              disabled={addHistoryMutation.isPending}
            >
              {t("addHistory")}
            </Button>
          </div>
        </div>

        <ul className="mt-3 space-y-2">
          {(historyQuery.data ?? []).map((row) => (
            <li key={row.id} className="surface-card flex flex-wrap items-center gap-3 p-3 text-sm">
              <span className="font-medium text-foreground">
                {row.crop} · {o(row.season)} {row.year}
              </span>
              <span className="text-muted-foreground">
                {row.yield_quintals !== null ? `${row.yield_quintals} q` : "—"}
                {row.disease ? ` · ${row.disease}` : ""}
                {row.fertilizer ? ` · ${row.fertilizer}` : ""}
              </span>
              <Button
                className="ml-auto"
                size="sm"
                variant="ghost"
                onClick={() => deleteHistoryMutation.mutate(row.id)}
              >
                {t("delete")}
              </Button>
            </li>
          ))}
        </ul>
      </section>
    </AppShell>
  );
}
