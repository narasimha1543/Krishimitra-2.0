/**
 * Visual selection cards for farmers with limited literacy.
 *
 * Renders each option as a large tappable card with an emoji picture and a
 * short label. A toggle lets users switch to a plain dropdown list instead —
 * the original text selection is never removed, only complemented.
 *
 * The chosen view mode is remembered across screens and visits.
 */
import { useEffect, useState, type ReactNode } from "react";
import { LayoutGrid, List } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { optionEmoji } from "@/lib/agri/emoji";
import { NativeSelect } from "@/components/agri/Field";

const MODE_KEY = "krishimitra.visualMode";
type ViewMode = "cards" | "list";

function readStoredMode(): ViewMode {
  if (typeof window === "undefined") return "cards";
  return window.localStorage.getItem(MODE_KEY) === "list" ? "list" : "cards";
}

export interface VisualOption {
  value: string;
  label: string;
}

/**
 * Accessible card grid for a single-choice question.
 *
 * Cards are real buttons with `aria-pressed`, so they work with keyboards,
 * screen readers and large touch targets. Pass options through `o()` from the
 * i18n layer so labels follow the language switcher.
 */
export function VisualSelect({
  value,
  options,
  onChange,
  ariaLabel,
  trailing,
}: {
  value: string;
  options: VisualOption[];
  onChange: (value: string) => void;
  ariaLabel?: string;
  /** Extra control (e.g. a mic button) shown beside the view toggle. */
  trailing?: ReactNode;
}) {
  const { t } = useI18n();
  const [mode, setMode] = useState<ViewMode>(readStoredMode);

  useEffect(() => {
    try {
      window.localStorage.setItem(MODE_KEY, mode);
    } catch {
      // Private-mode browsers can block storage; the in-memory value still works.
    }
  }, [mode]);

  if (mode === "list") {
    return (
      <div className="space-y-1.5">
        <NativeSelect
          value={value}
          onChange={onChange}
          {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {optionEmoji(option.value)
                ? `${optionEmoji(option.value)} ${option.label}`
                : option.label}
            </option>
          ))}
        </NativeSelect>
        <div className="flex items-center justify-between gap-2">
          <ModeToggle mode={mode} onToggle={() => setMode("cards")} />
          {trailing}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-1.5">
      <div
        role="group"
        {...(ariaLabel ? { "aria-label": ariaLabel } : {})}
        className="grid grid-cols-2 gap-2 sm:grid-cols-3"
      >
        {options.map((option) => {
          const selected = option.value === value;
          const emoji = optionEmoji(option.value);
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={selected}
              onClick={() => onChange(option.value)}
              className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl border px-2 py-3 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                selected
                  ? "border-primary bg-secondary ring-2 ring-primary"
                  : "border-border bg-background hover:bg-secondary/50"
              }`}
            >
              {emoji ? (
                <span className="text-2xl leading-none" aria-hidden="true">
                  {emoji}
                </span>
              ) : null}
              <span className="text-sm font-semibold text-foreground">{option.label}</span>
            </button>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2">
        <ModeToggle mode={mode} onToggle={() => setMode("list")} />
        {trailing}
      </div>
    </div>
  );
}

function ModeToggle({ mode, onToggle }: { mode: ViewMode; onToggle: () => void }) {
  const { t } = useI18n();
  const isCards = mode === "cards";
  return (
    <button
      type="button"
      onClick={onToggle}
      className="inline-flex min-h-9 items-center gap-1 rounded-md px-1 text-xs font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      {isCards ? (
        <>
          <List className="size-3.5" aria-hidden="true" />
          {t("showAsList")}
        </>
      ) : (
        <>
          <LayoutGrid className="size-3.5" aria-hidden="true" />
          {t("showAsCards")}
        </>
      )}
    </button>
  );
}
