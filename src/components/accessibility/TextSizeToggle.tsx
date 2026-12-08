/**
 * Text-size control for low-vision users.
 *
 * Cycles the root font-size through 100% → 112.5% → 125% → 100%. Because the
 * whole design system is sized in rem, every screen scales up together.
 * The choice is remembered across visits.
 */
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";

const STORAGE_KEY = "krishimitra.textScale";
const SCALES = ["100%", "112.5%", "125%"] as const;
const BADGES = ["A", "A+", "A++"] as const;

function readStoredIndex(): number {
  if (typeof window === "undefined") return 0;
  const stored = window.localStorage.getItem(STORAGE_KEY);
  const index = SCALES.indexOf(stored as (typeof SCALES)[number]);
  return index >= 0 ? index : 0;
}

export function TextSizeToggle() {
  const { t } = useI18n();
  const [index, setIndex] = useState(0);

  // Apply after hydration so SSR markup stays in sync.
  useEffect(() => {
    setIndex(readStoredIndex());
  }, []);

  useEffect(() => {
    document.documentElement.style.fontSize = SCALES[index] ?? "100%";
  }, [index]);

  function cycle() {
    const next = (index + 1) % SCALES.length;
    setIndex(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, SCALES[next] ?? "100%");
    } catch {
      // Private-mode browsers can block storage; the in-memory value still works.
    }
  }

  return (
    <Button
      variant="ghost"
      size="sm"
      onClick={cycle}
      aria-label={t("textSize")}
      title={t("textSize")}
      className="min-h-11 px-3 text-sm font-bold"
    >
      <span aria-hidden="true">{BADGES[index]}</span>
    </Button>
  );
}
