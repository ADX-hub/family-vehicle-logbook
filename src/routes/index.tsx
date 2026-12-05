import { createFileRoute, redirect } from "@tanstack/react-router";

import { supabase } from "../integrations/supabase/client";
import { getRoleHome } from "../lib/auth-routing";

// The home route ships no og:image, so serve-time hosting can inject the
// project's social preview (explicit og:image or latest screenshot).
export const Route = createFileRoute("/")({
  ssr: false,
  beforeLoad: async () => {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) throw redirect({ to: "/login", replace: true });

    const { data: role, error } = await supabase.rpc("my_role");
    if (error) throw redirect({ to: "/login", replace: true });

    throw redirect({ to: getRoleHome(role), replace: true });
  },
  head: () => ({
    meta: [
      { title: "Vehicle Logbook" },
      {
        name: "description",
        content: "A simple family car logbook for daily distance and fuel.",
      },
      { property: "og:title", content: "Vehicle Logbook" },
      {
        property: "og:description",
        content: "A simple family car logbook for daily distance and fuel.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => null,
});
