import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AppShell } from "@/components/AppShell";
import { StatTile, rupees } from "@/components/agri/Field";
import { Button } from "@/components/ui/button";
import { useI18n } from "@/lib/i18n";
import { deleteReport, listReports } from "@/lib/krishi.functions";
import { summarizeReport, type ReportLine } from "@/lib/report-summary";

export const Route = createFileRoute("/_authenticated/reports")({
  head: () => ({
    meta: [
      { title: "Saved Farm Reports | KrishiMitra AI" },
      {
        name: "description",
        content: "Every rotation, fertiliser and disease report you saved, kept in one place.",
      },
      { property: "og:title", content: "Saved Farm Reports | KrishiMitra AI" },
      { property: "og:description", content: "Your saved farming advice history." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

/** Tiles for a report's headline numbers. Values may need m()-style filling. */
function HeadlineTiles({
  lines,
  m,
}: {
  lines: ReportLine[];
  m: (key: string, args?: (string | number)[]) => string;
}) {
  if (lines.length === 0) return null;
  return (
    <div className="mt-2 grid gap-3 sm:grid-cols-4">
      {lines.slice(0, 4).map((line) => (
        <StatTile
          key={line.label}
          label={t_label(line.label, m)}
          value={line.value.includes("{") ? fillBraces(line.value, m) : line.value}
        />
      ))}
    </div>
  );
}

function t_label(label: string, m: (key: string, args?: (string | number)[]) => string): string {
  // Known catalogue keys render translated; nutrient labels stay as-is.
  const known = [
    "confidence",
    "estimatedProfit",
    "possibleDisease",
    "totalCost",
    "area",
    "duration",
  ];
  return known.includes(label) ? m(label) : label;
}

function fillBraces(value: string, m: (key: string, args?: (string | number)[]) => string): string {
  const match = value.match(/^\{(-?[\d.]+)\}$/);
  if (!match) return value;
  const number = Number(match[1]);
  if (Number.isNaN(number)) return value;
  return m("daysUnit", [number]).includes("daysUnit") ? String(number) : m("daysUnit", [number]);
}

function ProductLines({ lines }: { lines: ReportLine[] }) {
  if (lines.length === 0) return null;
  return (
    <ul className="mt-2 space-y-1 text-sm text-muted-foreground">
      {lines.map((line) => (
        <li key={line.label} className="flex justify-between gap-3">
          <span className="font-medium capitalize text-foreground">{line.label}</span>
          <span>{line.value}</span>
        </li>
      ))}
    </ul>
  );
}

function Page() {
  const { t, m } = useI18n();
  const queryClient = useQueryClient();
  const fetchReports = useServerFn(listReports);
  const remove = useServerFn(deleteReport);

  const reportsQuery = useQuery({ queryKey: ["reports"], queryFn: () => fetchReports() });
  const removeMutation = useMutation({
    mutationFn: (id: string) => remove({ data: { id } }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["reports"] }),
    onError: () => toast.error(t("errorGeneric")),
  });

  const reports = reportsQuery.data ?? [];

  return (
    <AppShell title={t("reports")} description={t("reportsDesc")}>
      {reportsQuery.isPending ? (
        <p className="text-sm text-muted-foreground">{t("loading")}</p>
      ) : reports.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t("noReports")}</p>
      ) : (
        <ul className="space-y-3">
          {reports.map((report) => {
            const summary = summarizeReport(report.module, report.output);
            return (
              <li key={report.id} className="surface-card p-4">
                <div className="flex flex-wrap items-start gap-3">
                  <div className="flex-1">
                    <p className="text-xs font-semibold uppercase tracking-wide text-primary">
                      {t(report.module)}
                    </p>
                    <p className="font-medium text-foreground">{report.title}</p>
                    <p className="text-xs text-muted-foreground">
                      {new Date(report.created_at).toLocaleString()}
                    </p>
                  </div>
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => removeMutation.mutate(report.id)}
                    disabled={removeMutation.isPending}
                  >
                    {t("delete")}
                  </Button>
                </div>

                {summary.headline.length > 0 ? (
                  <HeadlineTiles lines={summary.headline} m={m} />
                ) : null}
                {summary.lines && summary.lines.length > 0 ? (
                  <ProductLines lines={summary.lines} />
                ) : null}

                <details className="mt-2">
                  <summary className="cursor-pointer text-sm text-muted-foreground">
                    {t("advice")}
                  </summary>
                  <pre className="mt-2 max-h-64 overflow-auto rounded-lg bg-muted p-3 text-xs text-muted-foreground">
                    {JSON.stringify(report.output, null, 2)}
                  </pre>
                </details>
              </li>
            );
          })}
        </ul>
      )}
    </AppShell>
  );
}
