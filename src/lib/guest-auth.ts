/**
 * Invisible "guest" sign-in.
 *
 * Farmers use the app without any login screen: when there is no session we
 * silently create an anonymous Supabase user once per browser. All farms,
 * history, calendars and reports keep working through the normal RLS rules
 * because the anonymous user has a real user id.
 *
 * If the account is later upgraded (email sign-in on /auth with the same
 * browser session) the data follows the user automatically via
 * `linkIdentity`/updateUser flows; nothing is lost either way.
 */
import { supabase } from "@/integrations/supabase/client";

const GUEST_FLAG = "krishimitra.guest";

function markGuest() {
  try {
    window.localStorage.setItem(GUEST_FLAG, "1");
  } catch {
    /* private mode — session still works, flag is cosmetic */
  }
}

export function isGuestSession(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(GUEST_FLAG) === "1";
  } catch {
    return false;
  }
}

/**
 * Ensure there is a usable session, creating an anonymous one when needed.
 * Returns the user id, or null when a session could not be established
 * (e.g. anonymous sign-ins are disabled on the project).
 */
export async function ensureGuestSession(): Promise<string | null> {
  const { data } = await supabase.auth.getSession();
  if (data.session?.user) return data.session.user.id;

  const { data: anon, error } = await supabase.auth.signInAnonymously({
    options: {
      data: {
        full_name: "Guest Farmer",
        language:
          (typeof window !== "undefined" && window.localStorage.getItem("krishimitra.language")) ||
          "en",
      },
    },
  });
  if (error || !anon.user) {
    console.error("[guest-auth] anonymous sign-in failed:", error?.message);
    return null;
  }
  markGuest();
  return anon.user.id;
}
