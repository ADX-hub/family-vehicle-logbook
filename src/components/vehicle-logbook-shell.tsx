import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "../integrations/supabase/client";

export function VehicleLogbookShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-background">
      <header className="flex min-h-16 items-center bg-primary px-5 text-primary-foreground">
        <p className="text-lg font-semibold tracking-tight">Vehicle Logbook</p>
      </header>
      <main className="flex flex-1 flex-col px-5">{children}</main>
    </div>
  );
}

export function LogoutButton({ label }: { label: string }) {
  const queryClient = useQueryClient();
  const [loggingOut, setLoggingOut] = useState(false);
  const [error, setError] = useState(false);

  async function handleLogout() {
    setLoggingOut(true);
    setError(false);
    await queryClient.cancelQueries();
    queryClient.clear();

    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      setError(true);
      setLoggingOut(false);
      return;
    }

    // A full reload clears every screen's memory, and also works when the
    // button is pressed on the login page itself (switched-off account).
    window.location.replace("/login");
  }

  return (
    <div className="w-full space-y-2">
      <button
        type="button"
        onClick={handleLogout}
        disabled={loggingOut}
        className="inline-flex h-12 w-full items-center justify-center rounded-lg border border-input bg-background px-4 text-base font-semibold text-foreground transition-colors hover:bg-accent disabled:cursor-not-allowed disabled:opacity-60"
      >
        {loggingOut ? "Logging out…" : label}
      </button>
      {error && (
        <p className="text-sm text-destructive" role="alert">
          Could not log out. Please try again.
        </p>
      )}
    </div>
  );
}
