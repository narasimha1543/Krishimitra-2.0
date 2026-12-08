/**
 * Geolocation + cached weather loading.
 *
 * - asks for GPS permission on mount (browser only)
 * - caches the last successful result in localStorage for 30 minutes
 * - falls back to the cached snapshot when the network call fails
 */
import { useCallback, useEffect, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getLiveWeather, type LiveWeather } from "@/lib/weather-live.functions";

const CACHE_KEY = "krishimitra.weather.cache";
export const CACHE_TTL_MS = 30 * 60 * 1000;

function readCache(): LiveWeather | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return JSON.parse(raw) as LiveWeather;
  } catch {
    return null;
  }
}

function writeCache(data: LiveWeather) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CACHE_KEY, JSON.stringify(data));
  } catch {
    /* storage full or blocked — cache is best effort */
  }
}

function getPosition(): Promise<{ latitude: number; longitude: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      reject(new Error("err.geoUnsupported"));
      return;
    }
    navigator.geolocation.getCurrentPosition(
      (position) =>
        resolve({ latitude: position.coords.latitude, longitude: position.coords.longitude }),
      () => reject(new Error("err.geoDenied")),
      { enableHighAccuracy: false, timeout: 12000, maximumAge: CACHE_TTL_MS },
    );
  });
}

export interface LiveWeatherState {
  data: LiveWeather | null;
  isLoading: boolean;
  error: string | null;
  isStale: boolean;
  refresh: () => void;
}

export function useLiveWeather(): LiveWeatherState {
  const fetchWeather = useServerFn(getLiveWeather);
  const [data, setData] = useState<LiveWeather | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(
    async (force: boolean) => {
      const cached = readCache();
      if (cached) setData(cached);
      if (!force && cached && Date.now() - cached.fetchedAt < CACHE_TTL_MS) {
        setIsLoading(false);
        setError(null);
        return;
      }

      setIsLoading(true);
      try {
        const coords = await getPosition();
        const response = await fetchWeather({ data: coords });
        if (response.ok) {
          setData(response.data);
          writeCache(response.data);
          setError(null);
        } else {
          setError(response.error);
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : "err.wxLoad");
      } finally {
        setIsLoading(false);
      }
    },
    [fetchWeather],
  );

  useEffect(() => {
    void load(false);
  }, [load]);

  return {
    data,
    isLoading,
    error,
    isStale: Boolean(data) && Date.now() - (data?.fetchedAt ?? 0) > CACHE_TTL_MS,
    refresh: () => void load(true),
  };
}
