import { useState } from "react";
import { createFileRoute, getRouteApi } from "@tanstack/react-router";

import { CorrectionsList } from "../components/admin/corrections-list";
import { MoneyTab } from "../components/admin/money-tab";
import { MonthlyTab } from "../components/admin/monthly-tab";
import { SetupTab } from "../components/admin/setup-tab";
import { FuelReviewCard, LogReviewCard } from "../components/admin/review-cards";
import { useReviewQueue, useTodayStatus } from "../components/admin/use-admin-data";
import { LogoutButton, VehicleLogbookShell } from "../components/vehicle-logbook-shell";
import { formatLogDate, istDate } from "../lib/ist-date";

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
  const { fullName, role, userId } = authenticatedRoute.useRouteContext();
  const canReview = role === "admin";
  const [tab, setTab] = useState<"today" | "monthly" | "money" | "setup">("today");
  const today = useTodayStatus();
  const queue = useReviewQueue();
  const toCheck = queue.data
    ? queue.data.logs.filter((l) => l.status === "submitted").length +
      queue.data.fuel.filter((f) => f.status === "submitted").length
    : 0;

  return (
    <VehicleLogbookShell>
      <section className="flex flex-1 flex-col gap-6 py-6">
        <div className="flex items-center justify-between gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">Hello, {fullName}</h1>
          <span className="rounded-full bg-secondary px-3 py-1 text-sm font-medium text-secondary-foreground">
            {canReview ? "Admin" : "Viewer"}
          </span>
        </div>

        <div
          className={`grid gap-1 rounded-lg bg-muted p-1 ${canReview ? "grid-cols-4" : "grid-cols-3"}`}
          role="tablist"
        >
          {(
            [
              ["today", "Today"],
              ["monthly", "Monthly"],
              ["money", "Money"],
              ["setup", "Setup"],
            ] as const
          )
            .filter(([key]) => key !== "setup" || canReview)
            .map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`h-10 rounded-md text-sm font-medium ${
                  tab === key ? "bg-background text-foreground shadow-sm" : "text-muted-foreground"
                }`}
              >
                {label}
                {key === "today" && toCheck > 0 && ` (${toCheck})`}
              </button>
            ))}
        </div>

        {tab === "monthly" && <MonthlyTab />}
        {tab === "money" && <MoneyTab canEdit={canReview} />}
        {tab === "setup" && canReview && <SetupTab myId={userId} />}
        {tab === "today" && (
          <>
            <CorrectionsList userId={userId} canReview={canReview} />
            <div className="space-y-2">
              <h2 className="text-lg font-semibold">Today · {formatLogDate(istDate())}</h2>
              {today.error && (
                <p className="text-destructive">Could not load today. Please refresh.</p>
              )}
              {today.data?.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center justify-between rounded-xl border border-border p-4"
                >
                  <div>
                    <p className="font-medium">🚙 {v.name}</p>
                    <p className="text-sm text-muted-foreground">
                      {!v.log && "Not started yet"}
                      {v.log?.status === "in_progress" &&
                        `On the road · started at ${v.log.start_km?.toLocaleString("en-IN")} km`}
                      {v.log &&
                        v.log.status !== "in_progress" &&
                        `${v.log.distance_km ?? 0} km · ${v.log.driver_name}`}
                    </p>
                  </div>
                  <span className="text-2xl">
                    {!v.log ? "⏸️" : v.log.status === "in_progress" ? "🟢" : "✅"}
                  </span>
                </div>
              ))}
            </div>

            <div className="space-y-3">
              <h2 className="text-lg font-semibold">
                Waiting for check{" "}
                {queue.data && <span className="text-muted-foreground">({toCheck})</span>}
              </h2>
              {queue.isLoading && <p className="text-muted-foreground">Loading…</p>}
              {queue.error && (
                <p className="text-destructive">Could not load the list. Please refresh.</p>
              )}
              {queue.data && toCheck === 0 && queue.data.forgotten.length === 0 && (
                <p className="rounded-xl border border-border p-4 text-muted-foreground">
                  All caught up. Nothing to check.
                </p>
              )}
              {queue.data?.forgotten.map((l) => (
                <LogReviewCard key={l.id} log={l} canReview={canReview} />
              ))}
              {queue.data?.logs.map((l) => (
                <LogReviewCard key={l.id} log={l} canReview={canReview} />
              ))}
              {queue.data?.fuel.map((f) => (
                <FuelReviewCard key={f.id} fuel={f} canReview={canReview} />
              ))}
            </div>
          </>
        )}

        <div className="mt-auto pt-6">
          <LogoutButton label="Log out" />
        </div>
      </section>
    </VehicleLogbookShell>
  );
}
