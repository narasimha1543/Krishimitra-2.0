/**
 * Shared loader for the farmer's farm plots and crop history.
 *
 * Uses the same react-query cache keys as the profile page, so data fetched
 * here is shared with it and prefilled values feel instant.
 */
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { listFarms, listHistory } from "@/lib/krishi.functions";

export interface FarmRow {
  id: string;
  name: string;
  area_acres: number;
  soil_type: string;
  current_crop: string;
  location: string;
  water_availability: string;
}

export interface HistoryRow {
  id: string;
  farm_id: string | null;
  crop: string;
  season: string;
  year: number;
  yield_quintals: number | null;
  disease: string;
  fertilizer: string;
}

export function useFarmSnapshot(): {
  farms: FarmRow[] | undefined;
  history: HistoryRow[] | undefined;
} {
  const fetchFarms = useServerFn(listFarms);
  const fetchHistory = useServerFn(listHistory);

  const farmsQuery = useQuery({ queryKey: ["farms"], queryFn: () => fetchFarms() });
  const historyQuery = useQuery({ queryKey: ["history"], queryFn: () => fetchHistory() });

  return { farms: farmsQuery.data, history: historyQuery.data };
}

/**
 * Resolve the crop the farmer most likely has in the ground right now:
 * the latest crop-history record, falling back to the first farm's current crop.
 * Returns a normalised knowledge-base id, or null when nothing is known.
 */
export function latestCropId(
  farms: FarmRow[] | undefined,
  history: HistoryRow[] | undefined,
  normalize: (value: string) => string,
): string | null {
  const latestHistory = history?.[0]?.crop;
  if (latestHistory) {
    const id = normalize(latestHistory);
    if (id) return id;
  }
  const farmCrop = farms?.[0]?.current_crop;
  if (farmCrop) {
    const id = normalize(farmCrop);
    if (id) return id;
  }
  return null;
}
