/**
 * Signed-in application shell: brand bar, module navigation, language switcher
 * and sign-out. Mobile users get a bottom-safe scrolling nav strip.
 */
import { Link, useNavigate } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  CalendarDays,
  FlaskConical,
  IndianRupee,
  LayoutDashboard,
  LogOut,
  MessagesSquare,
  Mic,
  Repeat,
  ScrollText,
  Sprout,
  Sun,
  UserRound,
} from "lucide-react";
import type { ReactNode } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useI18n } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { TextSizeToggle } from "@/components/accessibility/TextSizeToggle";

const NAV = [
  { to: "/talk", key: "talk", icon: MessagesSquare },
  { to: "/dashboard", key: "dashboard", icon: LayoutDashboard },
  { to: "/rotation", key: "rotation", icon: Repeat },
  { to: "/fertilizer", key: "fertilizer", icon: FlaskConical },
  { to: "/disease", key: "disease", icon: Mic },
  { to: "/calendar", key: "calendar", icon: CalendarDays },
  { to: "/weather", key: "weather", icon: Sun },
  { to: "/market", key: "market", icon: IndianRupee },
  { to: "/reports", key: "reports", icon: ScrollText },
  { to: "/profile", key: "profile", icon: UserRound },
] as const;

export function AppShell({
  title,
  description,
  children,
}: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const { t } = useI18n();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  async function handleSignOut() {
    await queryClient.cancelQueries();
    queryClient.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 border-b border-border/70 bg-background/85 backdrop-blur">
        <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-3">
          <Link to="/dashboard" className="flex min-w-0 items-center gap-2">
            <span className="gradient-field flex size-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground shadow-soft">
              <Sprout className="size-5" aria-hidden="true" />
            </span>
            <span className="truncate font-display text-lg font-bold text-foreground">
              {t("appName")}
            </span>
          </Link>
          <div className="ml-auto flex shrink-0 items-center gap-1">
            <TextSizeToggle />
            <LanguageSwitcher />
            <Button variant="ghost" size="sm" className="min-h-11" onClick={handleSignOut}>
              <LogOut className="size-4" aria-hidden="true" />
              <span className="hidden sm:inline">{t("signOut")}</span>
            </Button>
          </div>
        </div>
        <nav className="mx-auto flex w-full max-w-6xl gap-1.5 overflow-x-auto px-3 pb-2">
          {NAV.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="flex min-h-11 shrink-0 items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-secondary hover:text-secondary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              activeProps={{ className: "bg-secondary text-secondary-foreground" }}
            >
              <item.icon className="size-5" aria-hidden="true" />
              {t(item.key)}
            </Link>
          ))}
        </nav>
      </header>

      <main className="mx-auto w-full max-w-6xl px-4 py-6">
        <div className="mb-6">
          <h1 className="font-display text-2xl font-bold text-foreground sm:text-3xl">{title}</h1>
          {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
        </div>
        {children}
      </main>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-8 pt-4 text-xs text-muted-foreground">
        {t("appName")} — {t("tagline")}
      </footer>
    </div>
  );
}
