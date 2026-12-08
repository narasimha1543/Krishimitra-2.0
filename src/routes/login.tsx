/**
 * `/login` is a common way to reach the sign-in screen, but the real page
 * lives at `/auth`. Redirect so nobody ever hits a 404 from muscle memory.
 */
import { createFileRoute, redirect } from "@tanstack/react-router";

export const Route = createFileRoute("/login")({
  beforeLoad: () => {
    throw redirect({ to: "/auth", replace: true });
  },
});
