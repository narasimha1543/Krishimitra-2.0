import { Link, createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useQuery } from "@tanstack/react-query";
import { CalendarDays, FlaskConical, IndianRupee, Mic, Repeat, Sun } from "lucide-react";
import { AppShell } from "@/components/AppShell";
import { StatTile } from "@/components/agri/Field";
import { TalkToKrishiMitra } from "@/components/accessibility/TalkToKrishiMitra";
import { WeatherPanel } from "@/components/agri/WeatherPanel";
import { useLiveWeather } from "@/hooks/useLiveWeather";
import { useI18n } from "@/lib/i18n";
import { getCrop, cropLabel } from "@/lib/agri/crops";
import { getProfile, listFarms, listReports, listTasks } from "@/lib/krishi.functions";
import { useTaskReminders } from "@/hooks/useTaskReminders";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Farm Dashboard | KrishiMitra AI" },
      {
        name: "description",
        content:
          "See your farms, upcoming field tasks and saved advice at a glance, then jump into any farming tool.",
      },
      { property: "og:title", content: "Farm Dashboard | KrishiMitra AI" },
      {
        property: "og:description",
        content: "Your farms, today's tasks and saved farming advice in one place.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

const TOOLS = [
  { to: "/rotation", key: "rotation", desc: "rotationDesc", icon: Repeat },
  { to: "/fertilizer", key: "fertilizer", desc: "fertilizerDesc", icon: FlaskConical },
  { to: "/disease", key: "disease", desc: "diseaseDesc", icon: Mic },
  { to: "/calendar", key: "calendar", desc: "calendarDesc", icon: CalendarDays },
  { to: "/weather", key: "weather", desc: "weatherDesc", icon: Sun },
  { to: "/market", key: "market", desc: "marketDesc", icon: IndianRupee },
] as const;

function Page() {
  const { t, language } = useI18n();
  const weather = useLiveWeather();
  const fetchProfile = useServerFn(getProfile);
  const fetchFarms = useServerFn(listFarms);
  const fetchTasks = useServerFn(listTasks);
  const fetchReports = useServerFn(listReports);

  const profileQuery = useQuery({ queryKey: ["profile"], queryFn: () => fetchProfile() });
  const farmsQuery = useQuery({ queryKey: ["farms"], queryFn: () => fetchFarms() });
  const tasksQuery = useQuery({ queryKey: ["tasks"], queryFn: () => fetchTasks() });
  const reportsQuery = useQuery({ queryKey: ["reports"], queryFn: () => fetchReports() });

  const farms = farmsQuery.data ?? [];
  const tasks = tasksQuery.data ?? [];
  const todayIso = new Date().toISOString().slice(0, 10);
  const upcoming = tasks
    .filter((task) => task.status === "pending" && task.task_date >= todayIso)
    .slice(0, 5);

  // Toast today's/tomorrow's pending tasks once per day.
  useTaskReminders(tasks, t);
  const totalAcres = farms.reduce((sum, farm) => sum + Number(farm.area_acres), 0);
  const name = profileQuery.data?.full_name;

  return (
    <AppShell title={name ? `${t("welcome")}, ${name}` : t("dashboard")} description={t("tagline")}>
      <TalkToKrishiMitra className="mb-8" />

      <div className="grid gap-3 sm:grid-cols-4">
        <StatTile label={t("myFarms")} value={String(farms.length)} />
        <StatTile label={t("area")} value={`${totalAcres}`} />
        <StatTile label={t("upcoming")} value={String(upcoming.length)} />
        <StatTile label={t("reports")} value={String((reportsQuery.data ?? []).length)} />
      </div>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-semibold">{t("weather")}</h2>
        <WeatherPanel
          data={weather.data}
          isLoading={weather.isLoading}
          error={weather.error}
          isStale={weather.isStale}
          onRefresh={weather.refresh}
        />
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-semibold">{t("modules")}</h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {TOOLS.map((tool) => (
            <Link
              key={tool.to}
              to={tool.to}
              className="surface-card block p-4 transition-shadow hover:shadow-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <span className="gradient-field mb-2 flex size-12 items-center justify-center rounded-xl text-primary-foreground">
                <tool.icon className="size-6" aria-hidden="true" />
              </span>
              <p className="font-semibold text-foreground">{t(tool.key)}</p>
              <p className="text-sm text-muted-foreground">{t(tool.desc)}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <h2 className="mb-3 font-display text-lg font-semibold">{t("upcoming")}</h2>
        {tasksQuery.isPending ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : upcoming.length === 0 ? (
          <p className="text-sm text-muted-foreground">{t("noTasks")}</p>
        ) : (
          <ul className="space-y-2">
            {upcoming.map((task) => (
              <li
                key={task.id}
                className="surface-card flex flex-wrap items-center gap-3 p-3 text-sm"
              >
                <span className="w-24 shrink-0 font-medium text-foreground">{task.task_date}</span>
                <span className="flex-1">
                  <span className="font-medium text-foreground">{t(task.task)}</span>
                  <span className="block text-xs text-muted-foreground">
                    {getCrop(task.crop) ? cropLabel(getCrop(task.crop)!, language) : task.crop}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppShell>
  );
}
