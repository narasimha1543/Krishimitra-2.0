/**
 * Sign in / sign up screen (public).
 *
 * Supports email + password and Google sign-in. Language can be chosen before
 * signing in so first-time users are never stuck in an unfamiliar language.
 */
import { createFileRoute, useNavigate, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Sprout, Loader2 } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable/index";
import { useI18n } from "@/lib/i18n";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in — KrishiMitra AI" },
      {
        name: "description",
        content:
          "Sign in to KrishiMitra AI to get crop rotation, fertiliser, disease and calendar advice for your farm.",
      },
      { property: "og:title", content: "Sign in — KrishiMitra AI" },
      {
        property: "og:description",
        content: "Access your farm dashboard, saved reports and crop calendar.",
      },
    ],
  }),
  component: AuthPage,
});

const credentialsSchema = (t: (key: string) => string) =>
  z.object({
    email: z.string().trim().email(t("invalidEmail")).max(255),
    password: z.string().min(8, t("passwordMin")).max(72),
  });

function AuthPage() {
  const { t, language } = useI18n();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkEmail, setCheckEmail] = useState(false);
  const [resetMode, setResetMode] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  // Already signed in? Go straight to the dashboard.
  useEffect(() => {
    void supabase.auth.getSession().then(({ data }) => {
      if (data.session) navigate({ to: "/dashboard", replace: true });
    });
  }, [navigate]);

  async function handleSignIn(event: React.FormEvent) {
    event.preventDefault();
    const parsed = credentialsSchema(t).safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("errorGeneric"));
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.signInWithPassword(parsed.data);
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    navigate({ to: "/dashboard", replace: true });
  }

  async function handleSignUp(event: React.FormEvent) {
    event.preventDefault();
    const parsed = credentialsSchema(t).safeParse({ email, password });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("errorGeneric"));
      return;
    }
    if (fullName.trim().length < 2) {
      toast.error(t("required"));
      return;
    }
    setBusy(true);
    const { data, error } = await supabase.auth.signUp({
      ...parsed.data,
      options: {
        emailRedirectTo: window.location.origin,
        data: { full_name: fullName.trim(), phone: phone.trim(), language },
      },
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    if (data.session) {
      navigate({ to: "/dashboard", replace: true });
      return;
    }
    setCheckEmail(true);
  }

  async function handleReset(event: React.FormEvent) {
    event.preventDefault();
    const parsed = z
      .object({ email: z.string().trim().email(t("invalidEmail")).max(255) })
      .safeParse({ email });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? t("errorGeneric"));
      return;
    }
    setBusy(true);
    const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
      redirectTo: `${window.location.origin}/auth`,
    });
    setBusy(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    setResetSent(true);
  }

  async function handleGoogle() {
    setBusy(true);
    const result = await lovable.auth.signInWithOAuth("google", {
      redirect_uri: window.location.origin,
    });
    if (result.error) {
      setBusy(false);
      toast.error(result.error.message ?? t("errorGeneric"));
      return;
    }
    if (result.redirected) return;
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-4">
        <Link to="/" className="flex min-w-0 items-center gap-2">
          <span className="gradient-field flex size-9 shrink-0 items-center justify-center rounded-xl text-primary-foreground">
            <Sprout className="size-5" aria-hidden="true" />
          </span>
          <span className="truncate font-display text-lg font-bold">{t("appName")}</span>
        </Link>
        <div className="ml-auto shrink-0">
          <LanguageSwitcher />
        </div>
      </div>

      <div className="flex flex-1 items-center justify-center px-4 pb-12">
        <Card className="w-full max-w-md shadow-lift">
          <CardHeader>
            <CardTitle className="font-display text-2xl">{t("appName")}</CardTitle>
            <CardDescription>{t("tagline")}</CardDescription>
          </CardHeader>
          <CardContent>
            {checkEmail ? (
              <div className="space-y-3 text-sm">
                <p className="font-medium text-foreground">{t("checkEmailTitle")}</p>
                <p className="text-muted-foreground">{t("checkEmailBody", [email])}</p>
                <Button variant="outline" className="w-full" onClick={() => setCheckEmail(false)}>
                  {t("back")}
                </Button>
              </div>
            ) : resetSent ? (
              <div className="space-y-3 text-sm">
                <p className="font-medium text-foreground">{t("resetEmailTitle")}</p>
                <p className="text-muted-foreground">{t("resetEmailBody", [email])}</p>
                <Button variant="outline" className="w-full" onClick={() => setResetSent(false)}>
                  {t("back")}
                </Button>
              </div>
            ) : resetMode ? (
              <form className="space-y-4" onSubmit={handleReset}>
                <div className="space-y-2">
                  <Label htmlFor="reset-email">{t("email")}</Label>
                  <Input
                    id="reset-email"
                    type="email"
                    autoComplete="email"
                    required
                    maxLength={255}
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full" disabled={busy}>
                  {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                  {t("resetSend")}
                </Button>
                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => setResetMode(false)}
                >
                  {t("back")}
                </Button>
              </form>
            ) : (
              <Tabs defaultValue="signin">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="signin">{t("signIn")}</TabsTrigger>
                  <TabsTrigger value="signup">{t("signUp")}</TabsTrigger>
                </TabsList>

                <TabsContent value="signin">
                  <form className="space-y-4" onSubmit={handleSignIn}>
                    <div className="space-y-2">
                      <Label htmlFor="signin-email">{t("email")}</Label>
                      <Input
                        id="signin-email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={255}
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signin-password">{t("password")}</Label>
                      <Input
                        id="signin-password"
                        type="password"
                        autoComplete="current-password"
                        required
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                    </div>
                    <Button type="submit" className="w-full" disabled={busy}>
                      {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                      {t("signIn")}
                    </Button>
                    <Button
                      type="button"
                      variant="link"
                      className="w-full"
                      onClick={() => {
                        setResetMode(true);
                        setResetSent(false);
                      }}
                    >
                      {t("forgotPassword")}
                    </Button>
                  </form>
                </TabsContent>

                <TabsContent value="signup">
                  <form className="space-y-4" onSubmit={handleSignUp}>
                    <div className="space-y-2">
                      <Label htmlFor="signup-name">{t("fullName")}</Label>
                      <Input
                        id="signup-name"
                        required
                        maxLength={120}
                        value={fullName}
                        onChange={(event) => setFullName(event.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-phone">{t("phone")}</Label>
                      <Input
                        id="signup-phone"
                        type="tel"
                        inputMode="tel"
                        maxLength={20}
                        value={phone}
                        onChange={(event) => setPhone(event.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-email">{t("email")}</Label>
                      <Input
                        id="signup-email"
                        type="email"
                        autoComplete="email"
                        required
                        maxLength={255}
                        value={email}
                        onChange={(event) => setEmail(event.target.value)}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="signup-password">{t("password")}</Label>
                      <Input
                        id="signup-password"
                        type="password"
                        autoComplete="new-password"
                        required
                        minLength={8}
                        value={password}
                        onChange={(event) => setPassword(event.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">{t("passwordHint")}</p>
                    </div>
                    <Button type="submit" className="w-full" disabled={busy}>
                      {busy ? <Loader2 className="size-4 animate-spin" /> : null}
                      {t("signUp")}
                    </Button>
                  </form>
                </TabsContent>
              </Tabs>
            )}

            {!checkEmail ? (
              <>
                <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  or
                  <span className="h-px flex-1 bg-border" />
                </div>
                <Button variant="outline" className="w-full" disabled={busy} onClick={handleGoogle}>
                  Continue with Google
                </Button>
              </>
            ) : null}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
