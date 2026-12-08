import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { WeatherPanel } from "@/components/agri/WeatherPanel";
import { useLiveWeather } from "@/hooks/useLiveWeather";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useI18n } from "@/lib/i18n";
import { getWeather, type WeatherResult } from "@/lib/weather.functions";
import { formatDayLabel } from "@/lib/weather-codes";
import { friendlyError } from "@/lib/errors";

export const Route = createFileRoute("/_authenticated/weather")({
  head: () => ({
    meta: [
      { title: "Farm Weather Forecast | KrishiMitra AI" },
      {
        name: "description",
        content:
          "Seven-day rain and temperature forecast for your village with spraying and irrigation advice.",
      },
      { property: "og:title", content: "Farm Weather Forecast | KrishiMitra AI" },
      {
        property: "og:description",
        content: "Rainfall-aware advisories so you spray and irrigate on the right day.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  const { t, m } = useI18n();
  const live = useLiveWeather();
  const fetchWeather = useServerFn(getWeather);
  const [place, setPlace] = useState("");
  const [result, setResult] = useState<WeatherResult | null>(null);

  const search = useMutation({
    mutationFn: (value: string) => fetchWeather({ data: { place: value } }),
    onSuccess: (response) => {
      if (response.ok) setResult(response.data);
      else {
        setResult(null);
        toast.error(m(response.error, response.errorArgs));
      }
    },
    onError: (error) => toast.error(friendlyError(error, m, t("errorGeneric"))),
  });

  return (
    <AppShell title={t("weather")} description={t("weatherDesc")}>
      <div className="mb-8">
        <WeatherPanel
          data={live.data}
          isLoading={live.isLoading}
          error={live.error}
          isStale={live.isStale}
          onRefresh={live.refresh}
        />
      </div>

      <form
        className="surface-card flex flex-wrap gap-3 p-5"
        onSubmit={(event) => {
          event.preventDefault();
          if (place.trim().length < 2) {
            toast.error(t("required"));
            return;
          }
          search.mutate(place.trim());
        }}
      >
        <Input
          className="max-w-xs"
          value={place}
          placeholder={t("searchLocation")}
          onChange={(event) => setPlace(event.target.value)}
        />
        <Button type="submit" size="xl" disabled={search.isPending}>
          {search.isPending ? t("loading") : t("search")}
        </Button>
      </form>

      {result ? (
        <div className="mt-6 space-y-4">
          <div className="surface-card p-5">
            <h2 className="font-display text-xl font-bold text-foreground">{result.place}</h2>
            <p className="text-sm text-muted-foreground">{result.region}</p>
            <p className="mt-3 text-sm text-foreground">{m(result.advisory)}</p>
          </div>
          <div>
            <h3 className="mb-2 font-display text-lg font-semibold">{t("forecast")}</h3>
            <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-7">
              {result.days.map((day) => (
                <div key={day.date} className="surface-card p-3 text-sm">
                  <p className="text-xs font-semibold uppercase text-muted-foreground">
                    {formatDayLabel(day.date)}
                  </p>
                  <p className="mt-1 font-display text-lg font-bold text-foreground">
                    {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {t("rainChance")}: {day.rainChance}% · {day.rainMm} mm
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
