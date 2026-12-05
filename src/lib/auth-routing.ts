import type { Enums } from "../integrations/supabase/types";

export type AppRole = Enums<"app_role">;
export type AppHomeRoute = "/driver" | "/dashboard" | "/login";

export function getRoleHome(role: AppRole | null): AppHomeRoute {
  if (role === "driver") return "/driver";
  if (role === "admin" || role === "viewer") return "/dashboard";
  return "/login";
}