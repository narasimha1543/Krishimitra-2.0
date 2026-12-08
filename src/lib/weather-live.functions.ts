/**
 * Live weather for a GPS coordinate (Open-Meteo — no API key required).
 * Public server function: it only proxies coordinates to a forecast, so no
 * user data or secret is involved. All HTTP work stays on the server.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export interface LiveCurrent {
  temperature: number;
  apparentTemperature: number;
  humidity: number;
  windSpeed: number;
  rainChance: number;
  uvIndex: number;
  sunrise: string;
  sunset: string;
  weatherCode: number;
}

export interface LiveDay {
  date: string;
  tempMax: number;
  tempMin: number;
  rainMm: number;
  rainChance: number;
  weatherCode: number;
}

export interface LiveWeather {
  placeLabel: string;
  latitude: number;
  longitude: number;
  current: LiveCurrent;
  days: LiveDay[];
  rainChanceNext24h: number;
  rainMmNext24h: number;
  fetchedAt: number;
}

export type LiveWeatherResponse = { ok: true; data: LiveWeather } | { ok: false; error: string };

const inputSchema = z.object({
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

interface OpenMeteoResponse {
  current?: Record<string, number>;
  hourly?: { time: string[]; precipitation_probability: number[]; precipitation: number[] };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
    precipitation_sum: number[];
    precipitation_probability_max: number[];
    uv_index_max: number[];
    sunrise: string[];
    sunset: string[];
  };
}

interface ReverseGeocode {
  results?: { name: string; admin1?: string; country?: string }[];
}

async function reverseGeocode(latitude: number, longitude: number): Promise<string> {
  try {
    const url = new URL("https://geocoding-api.open-meteo.com/v1/search");
    url.searchParams.set("latitude", String(latitude));
    url.searchParams.set("longitude", String(longitude));
    url.searchParams.set("count", "1");
    url.searchParams.set("language", "en");
    const response = await fetch(url);
    if (!response.ok) return "Your location";
    const body = (await response.json()) as ReverseGeocode;
    const hit = body.results?.[0];
    if (!hit) return "Your location";
    return [hit.name, hit.admin1, hit.country].filter(Boolean).join(", ");
  } catch {
    return "Your location";
  }
}

export const getLiveWeather = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => inputSchema.parse(input))
  .handler(async ({ data }): Promise<LiveWeatherResponse> => {
    const url = new URL("https://api.open-meteo.com/v1/forecast");
    url.searchParams.set("latitude", String(data.latitude));
    url.searchParams.set("longitude", String(data.longitude));
    url.searchParams.set(
      "current",
      "temperature_2m,relative_humidity_2m,apparent_temperature,precipitation,weather_code,wind_speed_10m",
    );
    url.searchParams.set("hourly", "precipitation_probability,precipitation");
    url.searchParams.set(
      "daily",
      "weather_code,temperature_2m_max,temperature_2m_min,precipitation_sum,precipitation_probability_max,uv_index_max,sunrise,sunset",
    );
    url.searchParams.set("forecast_days", "7");
    url.searchParams.set("wind_speed_unit", "kmh");
    url.searchParams.set("timezone", "auto");

    let body: OpenMeteoResponse;
    try {
      const response = await fetch(url);
      if (!response.ok) return { ok: false, error: "err.wxUnavailable" };
      body = (await response.json()) as OpenMeteoResponse;
    } catch {
      return { ok: false, error: "err.wxUnreachable" };
    }

    const daily = body.daily;
    const current = body.current;
    if (!daily || !current) return { ok: false, error: "err.wxNoForecast" };

    const hourly = body.hourly;
    const next24 = hourly ? hourly.time.slice(0, 24) : [];
    const rainChanceNext24h = next24.reduce(
      (max, _value, index) => Math.max(max, hourly?.precipitation_probability[index] ?? 0),
      0,
    );
    const rainMmNext24h = next24.reduce(
      (sum, _value, index) => sum + (hourly?.precipitation[index] ?? 0),
      0,
    );

    const days: LiveDay[] = daily.time.map((date, index) => ({
      date,
      tempMax: daily.temperature_2m_max[index] ?? 0,
      tempMin: daily.temperature_2m_min[index] ?? 0,
      rainMm: daily.precipitation_sum[index] ?? 0,
      rainChance: daily.precipitation_probability_max[index] ?? 0,
      weatherCode: daily.weather_code[index] ?? 0,
    }));

    return {
      ok: true,
      data: {
        placeLabel: await reverseGeocode(data.latitude, data.longitude),
        latitude: data.latitude,
        longitude: data.longitude,
        current: {
          temperature: current["temperature_2m"] ?? 0,
          apparentTemperature: current["apparent_temperature"] ?? 0,
          humidity: current["relative_humidity_2m"] ?? 0,
          windSpeed: current["wind_speed_10m"] ?? 0,
          rainChance: daily.precipitation_probability_max[0] ?? 0,
          uvIndex: daily.uv_index_max[0] ?? 0,
          sunrise: daily.sunrise[0] ?? "",
          sunset: daily.sunset[0] ?? "",
          weatherCode: current["weather_code"] ?? 0,
        },
        days,
        rainChanceNext24h,
        rainMmNext24h: Math.round(rainMmNext24h * 10) / 10,
        fetchedAt: Date.now(),
      },
    };
  });
