import { useState } from "react";
import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { DayCard } from "../components/driver/day-card";
import { FuelSection } from "../components/driver/fuel-section";
import { MoneySection } from "../components/driver/money-section";
import { StartDayForm } from "../components/driver/start-day-form";
import { useMyVehicles, useRecentDays } from "../components/driver/use-driver-day";
import { LogoutButton, VehicleLogbookShell } from "../components/vehicle-logbook-shell";
import { L } from "../lib/driver-labels";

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
  const { fullName, userId } = authenticatedRoute.useRouteContext();
  const vehicles = useMyVehicles();
  const [chosenId, setChosenId] = useState<string | undefined>();
  const vehicleId = chosenId ?? vehicles.data?.[0]?.id;
  const days = useRecentDays(vehicleId);
  const vehicle = vehicles.data?.find((v) => v.id === vehicleId);
  const cardProps = {
    userId,
    vehicleId: vehicleId ?? "",
    dailyKmAlert: vehicle?.daily_km_alert ?? 300,
  };

  return (
    <VehicleLogbookShell>
      <section className="flex flex-1 flex-col gap-5 py-6">
        <h1 className="text-2xl font-semibold tracking-tight text-foreground">Hello, {fullName}</h1>

        {vehicles.isLoading && <p className="text-muted-foreground">…</p>}
        {vehicles.error && (
          <p className="text-destructive">Could not load your vehicle. Please refresh.</p>
        )}
        {vehicles.data && vehicles.data.length === 0 && (
          <p className="rounded-lg border border-border p-4 text-foreground">{L.noVehicle}</p>
        )}

        {vehicles.data && vehicles.data.length > 1 && (
          <select
            value={vehicleId}
            onChange={(e) => setChosenId(e.target.value)}
            className="h-12 rounded-lg border border-input bg-background px-3 text-base"
          >
            {vehicles.data.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        )}
        {vehicles.data?.length === 1 && (
          <p className="text-muted-foreground">🚙 {vehicles.data[0]?.name}</p>
        )}

        {days.error && (
          <p className="text-destructive">Could not load today's log. Please refresh.</p>
        )}
        {days.data && vehicleId && (
          <>
            {days.data.todayLog && <DayCard log={days.data.todayLog} isToday {...cardProps} />}
            {!days.data.todayLog && (
              <StartDayForm
                key={vehicleId}
                userId={userId}
                vehicleId={vehicleId}
                today={days.data.today}
                yesterday={days.data.yesterday}
                allowYesterday={!days.data.yesterdayLog}
                lastReading={days.data.lastReading}
              />
            )}
            {days.data.yesterdayLog && (
              <DayCard log={days.data.yesterdayLog} isToday={false} {...cardProps} />
            )}
            <FuelSection
              key={`fuel-${vehicleId}`}
              userId={userId}
              vehicleId={vehicleId}
              yesterday={days.data.yesterday}
              tankCapacity={vehicle?.tank_capacity_l ?? null}
              lastReading={days.data.lastReading}
            />
            <MoneySection key={`money-${vehicleId}`} vehicleId={vehicleId} />
          </>
        )}

        <div className="mt-auto pt-6">
          <LogoutButton label="Log out / লগ আউট" />
        </div>
      </section>
    </VehicleLogbookShell>
  );
}
