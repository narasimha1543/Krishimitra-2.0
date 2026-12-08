/**
 * Weather lookup for the dashboard and weather page.
 *
 * Uses the free Open-Meteo geocoding + forecast APIs (no API key required), so
 * this is a public server function. It only proxies a place name to a forecast;
 * no user data is involved.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export interface ForecastDay {
  date: string;
  tempMax: number;
  tempMin: number;
  rainMm: number;
  rainChance: number;
}

export interface WeatherResult {
  place: string;
  region: string;
  days: ForecastDay[];
  advisory: string;
}

export type WeatherResponse =
  { ok: true; data: WeatherResult } | { ok: false; error: string; errorArgs?: (string | number)[] };

const inputSchema = z.object({
  place: z.string().trim().min(2, "Enter at least 2 characters").max(80),
});

interface GeocodeResponse {
  results?: {
    name: string;
    admin1?: string;
    country?: string;
    latitude: number;
    longitude: number;
  }[];
}

interface ForecastResponse {
  daily?: {
    time: string[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
  };
}

/** Build progressively looser queries so local names like "LB Nagar" still resolve. */
function candidateQueries(raw: string): string[] {
  const cleaned = raw
    .replace(/[^\p{L}\p{N}\s,.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  const words = cleaned.split(/[\s,]+/).filter(Boolean);
  const list = [
    cleaned,
    ...(words.length > 1 ? [words.slice(1).join(" "), words[words.length - 1]!, words[0]!] : []),
  ];
  return [...new Set(list.filter((value) => value.length >= 2))];
}

async function geocode(raw: string) {
  for (const query of candidateQueries(raw)) {
    const geoUrl = new URL("https://geocoding-api.open-meteo.com/v1/search");
    geoUrl.searchParams.set("name", query);
    geoUrl.searchParams.set("count", "1");
    geoUrl.searchParams.set("language", "en");
    let geoResponse: Response;
    try {
      geoResponse = await fetch(geoUrl);
    } catch {
      continue;
    }
    if (!geoResponse.ok) continue;
    const geo = (await geoResponse.json()) as GeocodeResponse;
    const hit = geo.results?.[0];
    if (hit) return hit;
  }
  return null;
}

export const getWeather = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<WeatherResponse> => {
    const place = await geocode(data.place);
    if (!place) {
      return {
        ok: false,
        error: "err.placeNotFound",
        errorArgs: [data.place],
      };
    }

    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(place.latitude));
    url.searchParams.set("longitude", String(place.longitude));
    url.searchParams.set(
      "daily",
      "temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max",
    );
    url.searchParams.set("forecast_days", "7");
    url.searchParams.set("timezone", "auto");

    let response: Response;
    try {
      response = await fetch(url);
    } catch {
      return { ok: false, error: "err.wxUnreachable" };
    }
    if (!response.ok) return { ok: false, error: "err.wxUnavailable" };
    const forecast = (await response.json()) as ForecastResponse;
    const daily = forecast.daily;
    if (!daily) return { ok: false, error: "err.wxNoForecast" };

    const days: ForecastDay[] = daily.time.map((date, index) => ({
      date,
      tempMax: daily.temperature_2m_max[index] ?? 0,
      tempMin: daily.temperature_2m_min[index] ?? 0,
      rainMm: daily.precipitation_sum[index] ?? 0,
      rainChance: daily.precipitation_probability_max[index] ?? 0,
    }));

    // Farm advisory derived from the next three days of rainfall. The engine
    // returns a catalogue key — the UI renders it with m() so it follows the
    // language switcher like every other generated sentence.
    const nextRain = days.slice(0, 3).reduce((sum, day) => sum + day.rainMm, 0);
    const advisory =
      nextRain >= 25 ? "wx.adv.heavyRain" : nextRain >= 5 ? "wx.adv.lightRain" : "wx.adv.dry";

    return {
      ok: true,
      data: {
        place: place.name,
        region: [place.admin1, place.country].filter(Boolean).join(", "),
        days,
        advisory,
      },
    };
  });
