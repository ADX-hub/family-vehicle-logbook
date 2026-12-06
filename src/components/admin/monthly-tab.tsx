import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import type { SupabaseClient } from "@supabase/supabase-js";

import { supabase } from "../../integrations/supabase/client";
import { monthLabel, rupees } from "../../lib/money";
import { ExportButton } from "./export-button";

type DteRow = {
  vehicle_id: string;
  month: string;
  km_per_litre: number | null;
  rupees_per_km: number | null;
};

function useMonthly() {
  return useQuery({
    queryKey: ["admin-monthly"],
    queryFn: async () => {
      // v_dte_mileage comes from SQL script 4 and is not in the generated types yet.
      const untyped = supabase as unknown as SupabaseClient;
      const [summary, vehicles, dte] = await Promise.all([
        supabase.from("v_monthly_summary").select("*").order("month", { ascending: false }),
        supabase.from("vehicles").select("id, name"),
        untyped.from("v_dte_mileage").select("vehicle_id, month, km_per_litre, rupees_per_km"),
      ]);
      const dteRows = (dte.error ? [] : (dte.data ?? [])) as DteRow[];
      if (summary.error) throw summary.error;
      if (vehicles.error) throw vehicles.error;
      const names = new Map((vehicles.data ?? []).map((v) => [v.id, v.name]));
      return (summary.data ?? []).map((r) => {
        const d = dteRows.find((x) => x.vehicle_id === r.vehicle_id && x.month === r.month);
        return {
          ...r,
          vehicle_name: names.get(r.vehicle_id ?? "") ?? "Vehicle",
          dte_km_per_litre: d?.km_per_litre ?? null,
          rupees_per_km: d?.rupees_per_km ?? null,
        };
      });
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

      <ExportButton
        month={month}
        summary={rows.map((r) => ({
          vehicle_name: r.vehicle_name,
          total_km: Number(r.total_km ?? 0),
          operating_days: Number(r.operating_days ?? 0),
          avg_daily_km: r.avg_daily_km,
          opening_km: r.opening_km,
          closing_km: r.closing_km,
          litres: Number(r.litres ?? 0),
          fuel_spend_inr: Number(r.fuel_spend_inr ?? 0),
          avg_price_per_litre: r.avg_price_per_litre,
          km_per_litre: r.km_per_litre ?? r.dte_km_per_litre,
          mileage_method:
            r.km_per_litre !== null
              ? "Full tank to full tank"
              : r.dte_km_per_litre !== null
                ? "DTE readings"
                : "Not enough data",
          rupees_per_km: r.rupees_per_km,
        }))}
      />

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
              label={
                r.km_per_litre !== null
                  ? "Mileage (full tanks)"
                  : r.dte_km_per_litre !== null
                    ? "Mileage (DTE estimate)"
                    : "Mileage"
              }
              value={
                r.km_per_litre !== null
                  ? `${r.km_per_litre} km/L`
                  : r.dte_km_per_litre !== null
                    ? `${r.dte_km_per_litre} km/L`
                    : "Not enough data"
              }
            />
            <Stat label="Fuel" value={`${Number(r.litres ?? 0)} L`} />
            <Stat label="Fuel cost" value={rupees(r.fuel_spend_inr)} />
            {r.rupees_per_km !== null && (
              <Stat label="Fuel cost per km" value={rupees(r.rupees_per_km)} />
            )}
            {r.km_per_litre !== null && r.dte_km_per_litre !== null && (
              <Stat label="DTE estimate" value={`${r.dte_km_per_litre} km/L`} />
            )}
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
        Mileage uses two full-tank fills when there are any. Otherwise it is worked out from the DTE
        readings (km driven + DTE at the end − DTE at the start) ÷ litres bought, which needs DTE at
        the start and end of the month and at least 50 km and 5 litres.
      </p>
    </div>
  );
}
