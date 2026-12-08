/**
 * Browser-safe helpers shared by the weather server function and the UI.
 * Maps WMO weather codes (Open-Meteo) to a label and a lucide icon name.
 */
export type WeatherIcon =
  | "sun"
  | "cloud-sun"
  | "cloud"
  | "cloud-fog"
  | "cloud-drizzle"
  | "cloud-rain"
  | "cloud-lightning"
  | "snowflake";

export interface WeatherCondition {
  label: string;
  icon: WeatherIcon;
}

export function describeWeatherCode(code: number): WeatherCondition {
  if (code === 0) return { label: "wx.clear", icon: "sun" };
  if (code <= 2) return { label: "wx.partly", icon: "cloud-sun" };
  if (code === 3) return { label: "wx.overcast", icon: "cloud" };
  if (code === 45 || code === 48) return { label: "wx.fog", icon: "cloud-fog" };
  if (code >= 51 && code <= 57) return { label: "wx.drizzle", icon: "cloud-drizzle" };
  if (code >= 61 && code <= 67) return { label: "wx.rain", icon: "cloud-rain" };
  if (code >= 71 && code <= 77) return { label: "wx.snow", icon: "snowflake" };
  if (code >= 80 && code <= 82) return { label: "wx.showers", icon: "cloud-rain" };
  if (code >= 85 && code <= 86) return { label: "wx.snowShowers", icon: "snowflake" };
  if (code >= 95) return { label: "wx.thunder", icon: "cloud-lightning" };
  return { label: "wx.mixed", icon: "cloud" };
}

export interface FarmAlert {
  id: "rain" | "heat" | "wind";
  message: string;
  tone: "sky" | "warning" | "soil";
}

/** Farm advisories derived from the numbers, kept out of the UI layer. */
export function buildFarmAlerts(input: {
  rainChanceNext24h: number;
  rainMmNext24h: number;
  temperature: number;
  windSpeed: number;
}): FarmAlert[] {
  const alerts: FarmAlert[] = [];
  if (input.rainChanceNext24h >= 50 || input.rainMmNext24h >= 1) {
    alerts.push({ id: "rain", tone: "sky", message: "alert.rain" });
  }
  if (input.temperature > 38) {
    alerts.push({
      id: "heat",
      tone: "warning",
      message: "alert.heat",
    });
  }
  if (input.windSpeed > 30) {
    alerts.push({
      id: "wind",
      tone: "soil",
      message: "alert.wind",
    });
  }
  return alerts;
}

export function formatClock(iso: string): string {
  const time = iso.includes("T") ? iso.split("T")[1]! : iso;
  const [hourText, minute] = time.split(":");
  const hour = Number(hourText);
  const suffix = hour >= 12 ? "PM" : "AM";
  const display = hour % 12 === 0 ? 12 : hour % 12;
  return `${display}:${minute ?? "00"} ${suffix}`;
}

export function formatDayLabel(iso: string): string {
  const days = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const date = new Date(`${iso}T00:00:00Z`);
  return `${days[date.getUTCDay()] ?? ""} ${iso.slice(8, 10)}/${iso.slice(5, 7)}`;
}
