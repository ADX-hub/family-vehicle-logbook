import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { LogoutButton, VehicleLogbookShell } from "../components/vehicle-logbook-shell";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({
    meta: [
      { title: "Dashboard | Vehicle Logbook" },
      { name: "description", content: "Vehicle Logbook dashboard." },
    ],
  }),
  component: DashboardPage,
});

const authenticatedRoute = getRouteApi("/_authenticated");

function DashboardPage() {
  const { fullName, role } = authenticatedRoute.useRouteContext();
  const roleLabel = role === "admin" ? "Admin" : "Viewer";

  return (
    <VehicleLogbookShell>
      <section className="flex flex-1 flex-col items-start justify-center gap-5 py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Hello, {fullName}</h1>
        <p className="rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
          {roleLabel}
        </p>
        <p className="text-base text-muted-foreground">Dashboard coming soon</p>
        <LogoutButton label="Log out" />
      </section>
    </VehicleLogbookShell>
  );
}