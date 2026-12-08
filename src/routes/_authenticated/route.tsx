/**
 * Auth gate for every signed-in screen — now with invisible guest access.
 *
 * `ssr: false` because the session lives in browser storage — the server cannot
 * read it, so gating server-side would loop on hard refresh.
 *
 * When there is no session we silently create an anonymous Supabase user
 * (see guest-auth.ts), so farmers land straight in the app with no login
 * screen. If anonymous sign-ins are disabled on the project (or fail), we
 * fall back to the classic /auth page so nobody is stuck.
 */
import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { ensureGuestSession } from "@/lib/guest-auth";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async () => {
    const { data, error } = await supabase.auth.getUser();

    if (!error && data.user) {
      return { user: data.user };
    }

    // No session — try an invisible guest sign-in before showing any login UI.
    const guestId = await ensureGuestSession();
    if (guestId) {
      const { data: userData, error: userError } = await supabase.auth.getUser();
      if (!userError && userData.user) {
        return { user: userData.user };
      }
    }

    // Anonymous sign-in unavailable (e.g. disabled in dashboard) → classic login.
    throw redirect({ to: "/auth" });
  },
  component: () => <Outlet />,
});
