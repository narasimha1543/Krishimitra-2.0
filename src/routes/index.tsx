import { createFileRoute, Link } from "@tanstack/react-router";
import { CalendarDays, FlaskConical, IndianRupee, Mic, Repeat, Sprout, Sun } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TalkToKrishiMitra } from "@/components/accessibility/TalkToKrishiMitra";
import { TextSizeToggle } from "@/components/accessibility/TextSizeToggle";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "KrishiMitra AI — One App. Every Farming Decision." },
      {
        name: "description",
        content:
          "AI crop rotation advice, exact fertiliser doses, voice-based disease diagnosis and a smart crop calendar — in English, Hindi and Telugu.",
      },
      { property: "og:title", content: "KrishiMitra AI — One App. Every Farming Decision." },
      {
        property: "og:description",
        content:
          "Four AI farming tools for Indian farmers: rotation, fertiliser, disease help and crop calendar.",
      },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = useI18n();
  const modules = [
    { to: "/rotation", icon: Repeat, title: t("rotation"), body: t("rotationDesc") },
    { to: "/fertilizer", icon: FlaskConical, title: t("fertilizer"), body: t("fertilizerDesc") },
    { to: "/disease", icon: Mic, title: t("disease"), body: t("diseaseDesc") },
    { to: "/calendar", icon: CalendarDays, title: t("calendar"), body: t("calendarDesc") },
    { to: "/weather", icon: Sun, title: t("weather"), body: t("weatherDesc") },
    { to: "/market", icon: IndianRupee, title: t("market"), body: t("marketDesc") },
  ];

  return (
    <div className="min-h-screen">
      <header className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-4">
        <span className="flex min-w-0 items-center gap-2">
          <span className="gradient-field flex size-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground">
            <Sprout className="size-5" aria-hidden="true" />
          </span>
          <span className="truncate font-display text-lg font-bold">{t("appName")}</span>
        </span>
        <div className="ml-auto flex shrink-0 items-center gap-1">
          <TextSizeToggle />
          <LanguageSwitcher />
          <Button asChild variant="ghost" size="sm" className="hidden min-h-11 sm:inline-flex">
            <Link to="/dashboard">{t("getStarted")}</Link>
          </Button>
        </div>
      </header>

      <section className="mx-auto w-full max-w-4xl px-4 py-12 text-center sm:py-20">
        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
          {t("tagline")}
        </p>
        <h1 className="mt-4 font-display text-4xl font-bold leading-tight text-foreground sm:text-5xl">
          {t("heroTitle")}
        </h1>
        <p className="mx-auto mt-4 max-w-2xl text-base text-muted-foreground sm:text-lg">
          {t("heroBody")}
        </p>
        <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
          <Button asChild size="xl" className="w-full sm:w-auto">
            <Link to="/dashboard">{t("getStarted")}</Link>
          </Button>
        </div>
        <div className="mx-auto mt-10 w-full max-w-md">
          <TalkToKrishiMitra />
        </div>
      </section>

      <section className="mx-auto grid w-full max-w-5xl gap-4 px-4 pb-20 sm:grid-cols-2">
        {modules.map((item) => (
          <Link key={item.title} to={item.to} className="focus-visible:outline-none">
            <Card className="surface-card h-full transition-shadow hover:shadow-soft focus-visible:ring-2 focus-visible:ring-ring">
              <CardContent className="flex items-start gap-3 pt-6">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground">
                  <item.icon className="size-6" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="font-display text-lg font-semibold">{item.title}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>
                </div>
              </CardContent>
            </Card>
          </Link>
        ))}
      </section>
    </div>
  );
}
