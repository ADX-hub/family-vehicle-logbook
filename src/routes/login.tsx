import { useState, type FormEvent } from "react";
import { createFileRoute, getRouteApi, redirect } from "@tanstack/react-router";

import { LogoutButton, VehicleLogbookShell } from "../components/vehicle-logbook-shell";
import { supabase } from "../integrations/supabase/client";
import { getRoleHome, type AppRole } from "../lib/auth-routing";

export const Route = createFileRoute("/login")({
  ssr: false,
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) return { isInactive: false, accountCheckFailed: false };

    const { data, error } = await supabase.rpc("my_role");
    if (error) return { isInactive: false, accountCheckFailed: true };

    const role = data as AppRole | null;
    if (role === null) return { isInactive: true, accountCheckFailed: false };

    throw redirect({ to: getRoleHome(role), replace: true });
  },
  head: () => ({
    meta: [
      { title: "Log in | Vehicle Logbook" },
      { name: "description", content: "Log in to Vehicle Logbook." },
    ],
  }),
  component: LoginPage,
});

const loginRoute = getRouteApi("/login");

function LoginPage() {
  const { isInactive, accountCheckFailed } = loginRoute.useRouteContext();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [inactiveAfterLogin, setInactiveAfterLogin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const navigate = Route.useNavigate();
  const showInactive = isInactive || inactiveAfterLogin;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage(null);
    setSubmitting(true);

    try {
      const { data, error } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password,
      });

      if (error || !data.user) {
        setMessage("Wrong email or password / ইমেইল বা পাসওয়ার্ড ভুল");
        return;
      }

      const { data: roleData, error: roleError } = await supabase.rpc("my_role");
      if (roleError) {
        setMessage("Unable to check your account. Please try again.");
        return;
      }

      const role = roleData as AppRole | null;
      if (role === null) {
        setInactiveAfterLogin(true);
        return;
      }

      await navigate({ to: getRoleHome(role), replace: true });
    } catch {
      setMessage("Unable to log in. Please check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <VehicleLogbookShell>
      <section className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-8">
        {showInactive ? (
          <div className="space-y-6" role="status">
            <p className="text-base leading-7 text-foreground">
              Your account is not active yet. Please tell the owner. / আপনার অ্যাকাউন্ট এখনো চালু
              হয়নি। মালিককে জানান।
            </p>
            <LogoutButton label="Log out / লগ আউট" />
          </div>
        ) : (
          <div className="space-y-8">
            <div className="space-y-2">
              <h1 className="text-2xl font-semibold tracking-tight text-foreground">Log in</h1>
              <p className="text-sm text-muted-foreground">Sign in to your Vehicle Logbook account.</p>
            </div>

            {(message || accountCheckFailed) && (
              <p className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive" role="alert">
                {message ?? "Unable to check your account. Please try again."}
              </p>
            )}

            <form className="space-y-5" onSubmit={handleSubmit}>
              <div className="space-y-2">
                <label htmlFor="email" className="text-sm font-medium text-foreground">
                  Email / ইমেইল
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <div className="space-y-2">
                <label htmlFor="password" className="text-sm font-medium text-foreground">
                  Password / পাসওয়ার্ড
                </label>
                <input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex h-12 w-full items-center justify-center rounded-lg bg-primary px-4 text-base font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Logging in…" : "Log in / লগ ইন"}
              </button>
            </form>
          </div>
        )}
      </section>
    </VehicleLogbookShell>
  );
}