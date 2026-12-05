import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { LogoutButton, VehicleLogbookShell } from "../components/vehicle-logbook-shell";

export const Route = createFileRoute("/_authenticated/driver")({
  head: () => ({
    meta: [
      { title: "Driver | Vehicle Logbook" },
      { name: "description", content: "Driver logbook home." },
    ],
  }),
  component: DriverPage,
});

const authenticatedRoute = getRouteApi("/_authenticated");

function DriverPage() {
  const { fullName } = authenticatedRoute.useRouteContext();

  return (
    <VehicleLogbookShell>
      <section className="flex flex-1 flex-col items-start justify-center gap-5 py-10">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Hello, {fullName}</h1>
        <p className="text-base text-muted-foreground">Driver screen coming soon</p>
        <LogoutButton label="Log out / লগ আউট" />
      </section>
    </VehicleLogbookShell>
  );
}