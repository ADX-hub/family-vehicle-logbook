import { describe, expect, it } from "vitest";

import { getRoleHome } from "../lib/auth-routing";

describe("role-based home routing", () => {
  it("sends drivers to their driver screen", () => {
    expect(getRoleHome("driver")).toBe("/driver");
  });

  it.each(["admin", "viewer"] as const)("sends %s users to the dashboard", (role) => {
    expect(getRoleHome(role)).toBe("/dashboard");
  });

  it("sends accounts with no active role to login", () => {
    expect(getRoleHome(null)).toBe("/login");
  });
});