import { useState } from "react";
import { useQuery } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { monthLabel, rupees } from "../../lib/money";

function useMonthly() {
  return useQuery({
    queryKey: ["admin-monthly"],
    queryFn: async () => {
      const [summary, vehicles] = await Promise.all([
        supabase.from("v_monthly_summary").select("*").order("month", { ascending: false }),
        supabase.from("vehicles").select("id, name"),
      ]);
      if (summary.error) throw summary.error;
      if (vehicles.error) throw vehicles.error;
      const names = new Map((vehicles.data ?? []).map((v) => [v.id, v.name]));
      return (summary.data ?? []).map((r) => ({
        ...r,
        vehicle_name: names.get(r.vehicle_id ?? "") ?? "Vehicle",
      }));
    },
  });
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-muted/60 p-3">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="text-lg font-semibold">{value}</p>
    </div>
  );
}

export function MonthlyTab() {
  const monthly = useMonthly();
  const months = [...new Set((monthly.data ?? []).map((r) => r.month).filter(Boolean))] as string[];
  const [chosen, setChosen] = useState<string | undefined>();
  const month = chosen ?? months[0];
  const rows = (monthly.data ?? []).filter((r) => r.month === month);

  if (monthly.isLoading) return <p className="text-muted-foreground">Loading…</p>;
  if (monthly.error)
    return <p className="text-destructive">Could not load the summary. Please refresh.</p>;
  if (!month)
    return (
      <p className="rounded-xl border border-border p-4 text-muted-foreground">No records yet.</p>
    );

  return (
    <div className="space-y-4">
      <select
        value={month}
        onChange={(e) => setChosen(e.target.value)}
        className="h-12 w-full rounded-lg border border-input bg-background px-3 text-base"
      >
        {months.map((m) => (
          <option key={m} value={m}>
            {monthLabel(m)}
          </option>
        ))}
      </select>

      {rows.map((r) => (
        <div key={r.vehicle_id} className="space-y-3 rounded-xl border border-border p-4">
          <p className="font-semibold">🚙 {r.vehicle_name}</p>
          <div className="grid grid-cols-2 gap-2">
            <Stat
              label="Total distance"
              value={`${Number(r.total_km ?? 0).toLocaleString("en-IN")} km`}
            />
            <Stat label="Days driven" value={String(r.operating_days ?? 0)} />
            <Stat
              label="Average per day"
              value={r.avg_daily_km !== null ? `${r.avg_daily_km} km` : "–"}
            />
            <Stat
              label="Mileage"
              value={r.km_per_litre !== null ? `${r.km_per_litre} km/L` : "Need 2 full tanks"}
            />
            <Stat label="Fuel" value={`${Number(r.litres ?? 0)} L`} />
            <Stat label="Fuel cost" value={rupees(r.fuel_spend_inr)} />
          </div>
          <p className="text-sm text-muted-foreground">
            Odometer {r.opening_km?.toLocaleString("en-IN") ?? "–"} →{" "}
            {r.closing_km?.toLocaleString("en-IN") ?? "–"} km
            {r.avg_price_per_litre !== null && ` · avg ${rupees(r.avg_price_per_litre)}/L`} ·{" "}
            {r.fuel_fills ?? 0} fills
          </p>
          {(Number(r.incomplete_days) > 0 || Number(r.awaiting_verification) > 0) && (
            <p className="text-sm text-destructive">
              {Number(r.incomplete_days) > 0 && `${r.incomplete_days} day(s) without End Day. `}
              {Number(r.awaiting_verification) > 0 &&
                `${r.awaiting_verification} day(s) not yet verified.`}
            </p>
          )}
        </div>
      ))}
      <p className="text-xs text-muted-foreground">
        Mileage is counted only between two full-tank fills, so it appears once there are two.
      </p>
    </div>
  );
}
