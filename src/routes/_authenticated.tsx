import { createFileRoute, Outlet, redirect } from "@tanstack/react-router";

import { supabase } from "../integrations/supabase/client";
import { getRoleHome, type AppRole } from "../lib/auth-routing";

export const Route = createFileRoute("/_authenticated")({
  ssr: false,
  beforeLoad: async ({ location }) => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) throw redirect({ to: "/login", replace: true });

    const { data, error } = await supabase.rpc("my_role");
    if (error) throw redirect({ to: "/login", replace: true });

    const role = data as AppRole | null;
    if (role === null) throw redirect({ to: "/login", replace: true });

    const home = getRoleHome(role);
    if (home !== location.pathname) throw redirect({ to: home, replace: true });

    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("full_name")
      .eq("id", user.id)
      .maybeSingle();

    if (profileError || !profile) {
      throw new Error("We could not load your profile. Please try again.");
    }

    return { fullName: profile.full_name, role, userId: user.id };
  },
  component: () => <Outlet />,
});
