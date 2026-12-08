/**
 * Weather presentation only — all fetching/caching lives in useLiveWeather.
 */
import {
  Cloud,
  CloudDrizzle,
  CloudFog,
  CloudLightning,
  CloudRain,
  CloudSun,
  Droplets,
  MapPin,
  RefreshCw,
  Snowflake,
  Sun,
  Sunrise,
  Sunset,
  Umbrella,
  Wind,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListenButton } from "@/components/accessibility/ListenButton";
import {
  buildFarmAlerts,
  describeWeatherCode,
  formatClock,
  formatDayLabel,
  type WeatherIcon,
} from "@/lib/weather-codes";
import type { LiveWeather } from "@/lib/weather-live.functions";
import { alertEmoji } from "@/lib/agri/visuals";
import { useI18n } from "@/lib/i18n";

const ICONS: Record<WeatherIcon, typeof Sun> = {
  sun: Sun,
  "cloud-sun": CloudSun,
  cloud: Cloud,
  "cloud-fog": CloudFog,
  "cloud-drizzle": CloudDrizzle,
  "cloud-rain": CloudRain,
  "cloud-lightning": CloudLightning,
  snowflake: Snowflake,
};

function WeatherGlyph({ code, className }: { code: number; className?: string }) {
  const Icon = ICONS[describeWeatherCode(code).icon];
  return <Icon className={className} aria-hidden="true" />;
}

const ALERT_TONES = {
  sky: "border-sky/40 bg-sky/10 text-foreground",
  warning: "border-warning/50 bg-warning/15 text-foreground",
  soil: "border-soil/40 bg-soil/10 text-foreground",
} as const;

function Metric({ icon: Icon, label, value }: { icon: typeof Sun; label: string; value: string }) {
  return (
    <div className="surface-card flex min-w-0 items-center gap-3 p-3">
      <Icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
      <div className="min-w-0">
        <p className="truncate text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </p>
        <p className="font-display text-base font-bold text-foreground">{value}</p>
      </div>
    </div>
  );
}

export function WeatherPanel({
  data,
  isLoading,
  error,
  isStale,
  onRefresh,
}: {
  data: LiveWeather | null;
  isLoading: boolean;
  error: string | null;
  isStale: boolean;
  onRefresh: () => void;
}) {
  const { t, m } = useI18n();
  if (isLoading && !data) {
    return (
      <div className="surface-card flex items-center gap-3 p-6 text-sm text-muted-foreground">
        <RefreshCw className="size-4 animate-spin" aria-hidden="true" />
        {t("gettingWeather")}
      </div>
    );
  }

  if (!data) {
    return (
      <div className="surface-card space-y-3 p-6">
        <p className="text-sm text-muted-foreground">
          {error ? m(error) : t("weatherUnavailable")}
        </p>
        <Button variant="outline" size="sm" onClick={onRefresh}>
          {t("tryAgain")}
        </Button>
      </div>
    );
  }

  const condition = describeWeatherCode(data.current.weatherCode);
  const alerts = buildFarmAlerts({
    rainChanceNext24h: data.rainChanceNext24h,
    rainMmNext24h: data.rainMmNext24h,
    temperature: data.current.temperature,
    windSpeed: data.current.windSpeed,
  });

  return (
    <div className="space-y-4">
      <div className="gradient-field grid grid-cols-[minmax(0,1fr)_auto] items-center gap-4 rounded-3xl p-5 text-primary-foreground shadow-soft sm:flex sm:justify-between">
        <div className="flex min-w-0 items-center gap-4">
          <WeatherGlyph code={data.current.weatherCode} className="size-12 shrink-0" />
          <div className="min-w-0">
            <p className="font-display text-3xl font-black leading-none">
              {Math.round(data.current.temperature)}°C
            </p>
            <p className="truncate text-sm opacity-90">
              {m(condition.label)} ·{" "}
              {t("feelsLike", [Math.round(data.current.apparentTemperature)])}
            </p>
            <p className="mt-1 flex items-center gap-1 truncate text-xs opacity-80">
              <MapPin className="size-3 shrink-0" aria-hidden="true" />
              {data.placeLabel}
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-2">
          <ListenButton
            className="border border-white/30 bg-white/15 text-primary-foreground hover:bg-white/25"
            text={[
              `${m(condition.label)}, ${Math.round(data.current.temperature)} degrees`,
              ...alerts.map((alert) => m(alert.message)),
            ].join(". ")}
          />
          <Button
            variant="secondary"
            size="sm"
            onClick={onRefresh}
            disabled={isLoading}
            className="shrink-0"
          >
            <RefreshCw
              className={isLoading ? "size-4 animate-spin" : "size-4"}
              aria-hidden="true"
            />
            {t("refresh")}
          </Button>
        </div>
      </div>

      {(error || isStale) && (
        <p className="text-xs text-muted-foreground">
          {error ? `${m(error)} ${t("cachedWeather")}` : t("cachedWeather")}
        </p>
      )}

      {alerts.length > 0 && (
        <ul className="space-y-2">
          {alerts.map((alert) => (
            <li
              key={alert.id}
              className={`flex items-start gap-2 rounded-2xl border p-3 text-sm font-medium ${ALERT_TONES[alert.tone]}`}
            >
              <span className="shrink-0 text-lg leading-none" aria-hidden="true">
                {alertEmoji(alert.id)}
              </span>
              {m(alert.message)}
            </li>
          ))}
        </ul>
      )}

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
        <Metric
          icon={Droplets}
          label={t("humidity")}
          value={`${Math.round(data.current.humidity)}%`}
        />
        <Metric
          icon={Wind}
          label={t("wind")}
          value={`${Math.round(data.current.windSpeed)} km/h`}
        />
        <Metric icon={Umbrella} label={t("rainChance")} value={`${data.current.rainChance}%`} />
        <Metric icon={Sun} label={t("uvIndex")} value={String(Math.round(data.current.uvIndex))} />
        <Metric icon={Sunrise} label={t("sunrise")} value={formatClock(data.current.sunrise)} />
        <Metric icon={Sunset} label={t("sunset")} value={formatClock(data.current.sunset)} />
      </div>

      <div>
        <h3 className="mb-2 font-display text-lg font-semibold">7-day forecast</h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
          {data.days.map((day) => (
            <div key={day.date} className="surface-card p-3 text-center">
              <p className="text-xs font-semibold uppercase text-muted-foreground">
                {formatDayLabel(day.date)}
              </p>
              <WeatherGlyph code={day.weatherCode} className="mx-auto my-2 size-7 text-primary" />
              <p className="font-display text-sm font-bold text-foreground">
                {Math.round(day.tempMax)}° / {Math.round(day.tempMin)}°
              </p>
              <p className="text-xs text-muted-foreground">
                {day.rainMm} mm · {day.rainChance}%
              </p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
