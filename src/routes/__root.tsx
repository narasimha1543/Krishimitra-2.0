import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  Outlet,
  Link,
  createRootRouteWithContext,
  useRouter,
  HeadContent,
  Scripts,
} from "@tanstack/react-router";
import { useEffect, type ReactNode } from "react";

import appCss from "../styles.css?url";
import { reportLovableError } from "../lib/lovable-error-reporting";
import { I18nProvider } from "@/lib/i18n";
import { translate } from "@/lib/i18n";
import { Toaster } from "@/components/ui/sonner";
import { OfflineBanner } from "@/components/accessibility/OfflineBanner";
import { supabase } from "@/integrations/supabase/client";

function NotFoundComponent() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-7xl font-bold text-foreground">404</h1>
        <h2 className="mt-4 text-xl font-semibold text-foreground">{translate("pageNotFound")}</h2>
        <p className="mt-2 text-sm text-muted-foreground">{translate("pageNotFoundBody")}</p>
        <div className="mt-6">
          <Link
            to="/"
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {translate("goHome")}
          </Link>
        </div>
      </div>
    </div>
  );
}

function ErrorComponent({ error, reset }: { error: Error; reset: () => void }) {
  console.error(error);
  const router = useRouter();
  useEffect(() => {
    reportLovableError(error, { boundary: "tanstack_root_error_component" });
  }, [error]);

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="max-w-md text-center">
        <h1 className="text-xl font-semibold tracking-tight text-foreground">
          {translate("errorTitle")}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">{translate("errorBody")}</p>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          <button
            onClick={() => {
              router.invalidate();
              reset();
            }}
            className="inline-flex items-center justify-center rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground transition-colors hover:bg-primary/90"
          >
            {translate("tryAgain")}
          </button>
          <a
            href="/"
            className="inline-flex items-center justify-center rounded-md border border-input bg-background px-4 py-2 text-sm font-medium text-foreground transition-colors hover:bg-accent"
          >
            {translate("goHome")}
          </a>
        </div>
      </div>
    </div>
  );
}

export const Route = createRootRouteWithContext<{ queryClient: QueryClient }>()({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { title: "KrishiMitra AI — Intelligent Farming Assistant" },
      {
        name: "description",
        content:
          "AI crop rotation advice, fertiliser doses, voice disease help and a smart crop calendar for Indian farmers.",
      },
      { name: "author", content: "KrishiMitra AI" },
      { property: "og:title", content: "KrishiMitra AI — Intelligent Farming Assistant" },
      {
        property: "og:description",
        content:
          "One app for every farming decision: rotation, fertiliser, disease diagnosis and crop calendar.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
      // theme-color is a <meta> tag, not a <link>: emitting it as a link produced
      // invalid `<link name="theme-color">` markup that React could not match
      // during hydration of <head>.
      { name: "theme-color", content: "#2c6e49" },
    ],
    links: [
      {
        rel: "stylesheet",
        href: appCss,
      },
      { rel: "icon", href: "/favicon.ico", type: "image/x-icon" },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      {
        rel: "stylesheet",
        href: "https://fonts.googleapis.com/css2?family=Baloo+2:wght@500;600;700&family=Noto+Sans:wght@400;500;600&family=Noto+Sans+Telugu:wght@400;500;600&family=Noto+Sans+Devanagari:wght@400;500;600&display=swap",
      },
    ],
  }),
  shellComponent: RootShell,
  component: RootComponent,
  notFoundComponent: NotFoundComponent,
  errorComponent: ErrorComponent,
});

/**
 * TanStack Start keeps request-scoped data in an AsyncLocalStorage created at
 * import time by @tanstack/start-storage-context. That module is reachable from
 * browser code (src/start.ts registers client middlewares), and in the browser
 * `node:async_hooks` is stubbed out — so `new AsyncLocalStorage()` throws and
 * every `ssr: false` route (dashboard, talk, all farming modules) renders blank:
 *
 *   TypeError: import_browser_external_node_async_hooks.AsyncLocalStorage is not a constructor
 *
 * The storage module reuses `globalThis[Symbol.for(...)]` when it is already
 * set, so seeding a no-op store here — before any module script runs — skips
 * the constructor entirely. Client code never reads this store; the server
 * still gets a real AsyncLocalStorage.
 */
const START_STORAGE_SEED = `(function(){var k=Symbol.for("tanstack-start:start-storage-context");if(!globalThis[k])globalThis[k]={run:function(_s,fn){return fn()},getStore:function(){return undefined}};})()`;

function RootShell({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <head>
        <HeadContent />
        <script dangerouslySetInnerHTML={{ __html: START_STORAGE_SEED }} />
      </head>
      <body>
        {children}
        <Scripts />
      </body>
    </html>
  );
}

function RootComponent() {
  const { queryClient } = Route.useRouteContext();
  const router = useRouter();

  // PWA: register the offline service worker once, in production only.
  useEffect(() => {
    if (typeof window === "undefined" || !import.meta.env.PROD) return;
    if (!("serviceWorker" in navigator)) return;
    const register = () => {
      void navigator.serviceWorker.register("/sw.js").catch(() => {
        /* offline support is best-effort */
      });
    };
    if (document.readyState === "complete") register();
    else window.addEventListener("load", register, { once: true });
  }, []);

  // Single global auth listener: keeps router + cache in sync with the session.
  useEffect(() => {
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      router.invalidate();
      if (event !== "SIGNED_OUT") queryClient.invalidateQueries();
    });
    return () => data.subscription.unsubscribe();
  }, [router, queryClient]);

  // Sync once the connection returns: refetch the views the farmer is on.
  useEffect(() => {
    const sync = () => void queryClient.invalidateQueries();
    window.addEventListener("online", sync);
    return () => window.removeEventListener("online", sync);
  }, [queryClient]);

  return (
    <QueryClientProvider client={queryClient}>
      <I18nProvider>
        {/* Required: nested routes render here. Removing <Outlet /> breaks all child routes. */}
        <Outlet />
        <OfflineBanner />
        <Toaster />
      </I18nProvider>
    </QueryClientProvider>
  );
}
