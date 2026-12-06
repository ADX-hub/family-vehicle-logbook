import { useState } from "react";

import { supabase } from "../../integrations/supabase/client";
import { downloadMonthExcel, type ExportSummary } from "../../lib/excel-export";
import { monthLabel } from "../../lib/money";

/** "2026-12-01" -> "2027-01-01" */
function nextMonth(month: string): string {
  const [y = 1970, m = 1] = month.split("-").map(Number);
  return m === 12 ? `${y + 1}-01-01` : `${y}-${String(m + 1).padStart(2, "0")}-01`;
}

export function ExportButton({ month, summary }: { month: string; summary: ExportSummary[] }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleClick() {
    setBusy(true);
    setError(null);
    try {
      const end = nextMonth(month);
      const [logs, fuel, money, people, vehicles] = await Promise.all([
        supabase
          .from("v_daily_logs")
          .select(
            "log_date, vehicle_name, driver_name, start_km, end_km, distance_km, places, remarks, status",
          )
          .gte("log_date", month)
          .lt("log_date", end),
        supabase
          .from("fuel_records")
          .select(
            "filled_at, odometer_km, litres, amount_inr, price_per_litre, is_full_tank, payment_source, pump_name, status, vehicle:vehicles!fuel_records_vehicle_id_fkey(name), driver:profiles!fuel_records_driver_id_fkey(full_name)",
          )
          .gte("filled_at", `${month}T00:00:00+05:30`)
          .lt("filled_at", `${end}T00:00:00+05:30`),
        supabase.from("v_fuel_money").select("*").eq("month", month),
        supabase.from("profiles").select("id, full_name"),
        supabase.from("vehicles").select("id, name"),
      ]);
      for (const r of [logs, fuel, money, people, vehicles]) if (r.error) throw r.error;
      const names = new Map((people.data ?? []).map((p) => [p.id, p.full_name]));
      const cars = new Map((vehicles.data ?? []).map((v) => [v.id, v.name]));

      await downloadMonthExcel(
        {
          monthLabel: monthLabel(month),
          logs: (logs.data ?? []).map((l) => ({
            log_date: l.log_date ?? "",
            vehicle_name: l.vehicle_name ?? "",
            driver_name: l.driver_name ?? "",
            start_km: l.start_km ?? 0,
            end_km: l.end_km,
            distance_km: l.distance_km,
            places: l.places,
            remarks: l.remarks,
            status: l.status ?? "",
          })),
          fuel: (
            (fuel.data ?? []) as unknown as {
              filled_at: string;
              odometer_km: number;
              litres: number;
              amount_inr: number;
              price_per_litre: number;
              is_full_tank: boolean;
              payment_source: string;
              pump_name: string | null;
              status: string;
              vehicle: { name: string } | null;
              driver: { full_name: string } | null;
            }[]
          ).map((f) => ({
            ...f,
            vehicle_name: f.vehicle?.name ?? "",
            driver_name: f.driver?.full_name ?? "",
          })),
          summary,
          money: (money.data ?? []).map((m) => ({
            driver_name: names.get(m.driver_id ?? "") ?? "",
            vehicle_name: cars.get(m.vehicle_id ?? "") ?? "",
            opening_balance_inr: Number(m.opening_balance_inr ?? 0),
            given_inr: Number(m.given_inr ?? 0),
            spent_inr: Number(m.spent_inr ?? 0),
            closing_balance_inr: Number(m.closing_balance_inr ?? 0),
          })),
        },
        `vehicle-logbook-${month.slice(0, 7)}.xlsx`,
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not make the Excel file.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        className="h-12 w-full rounded-lg border-2 border-primary text-base font-semibold text-primary disabled:opacity-50"
      >
        {busy ? "Preparing…" : `⬇️ Download Excel for ${monthLabel(month)}`}
      </button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
