/**
 * Offline banner — honest about what needs a connection.
 *
 * Shown only while the browser reports no network. The message is also
 * listenable (local text-to-speech works offline), and Retry re-loads the app
 * so farmers do not have to know how to fix a connection themselves.
 */
import { useEffect, useState } from "react";
import { WifiOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ListenButton } from "@/components/accessibility/ListenButton";
import { useI18n } from "@/lib/i18n";

export function OfflineBanner() {
  const { t } = useI18n();
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const update = () => setOffline(navigator.onLine === false);
    update();
    window.addEventListener("online", update);
    window.addEventListener("offline", update);
    return () => {
      window.removeEventListener("online", update);
      window.removeEventListener("offline", update);
    };
  }, []);

  if (!offline) return null;

  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto flex max-w-2xl flex-wrap items-center gap-3 rounded-2xl border border-warning/50 bg-card p-3 shadow-lift"
    >
      <WifiOff className="size-5 shrink-0 text-warning-foreground" aria-hidden="true" />
      <p className="min-w-0 flex-1 text-sm font-medium text-foreground">{t("offlineMessage")}</p>
      <div className="flex shrink-0 items-center gap-2">
        <ListenButton text={t("offlineMessage")} className="px-3" />
        <Button
          type="button"
          size="sm"
          className="min-h-11 px-4"
          onClick={() => window.location.reload()}
        >
          {t("retry")}
        </Button>
      </div>
    </div>
  );
}
