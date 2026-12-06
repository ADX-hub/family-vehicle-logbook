import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import type { RecordStatus } from "../../lib/driver-labels";
import { istDate, istYesterday } from "../../lib/ist-date";

export type LogRow = {
  id: string;
  log_date: string;
  vehicle_name: string;
  driver_name: string;
  start_km: number;
  end_km: number | null;
  distance_km: number | null;
  places: string | null;
  remarks: string | null;
  status: RecordStatus;
  start_photo_path: string;
  end_photo_path: string | null;
  is_unusual_distance: boolean | null;
  gap_from_previous_km: number | null;
  edit_reason: string | null;
};

export type FuelReviewRow = {
  id: string;
  filled_at: string;
  litres: number;
  amount_inr: number;
  price_per_litre: number;
  odometer_km: number;
  pump_name: string | null;
  is_full_tank: boolean;
  payment_source: "driver_cash" | "owner_direct";
  receipt_photo_path: string;
  status: RecordStatus;
  edit_reason: string | null;
  vehicle: { name: string } | null;
  driver: { full_name: string } | null;
};

/** Every active vehicle with its log for today, if any. */
export function useTodayStatus() {
  return useQuery({
    queryKey: ["admin-today"],
    queryFn: async () => {
      const today = istDate();
      const [vehicles, logs] = await Promise.all([
        supabase.from("vehicles").select("id, name").eq("is_active", true).order("name"),
        supabase
          .from("v_daily_logs")
          .select("vehicle_id, driver_name, start_km, end_km, distance_km, status")
          .eq("log_date", today),
      ]);
      if (vehicles.error) throw vehicles.error;
      if (logs.error) throw logs.error;
      return (vehicles.data ?? []).map((v) => ({
        ...v,
        log: (logs.data ?? []).find((l) => l.vehicle_id === v.id) ?? null,
      }));
    },
  });
}

/** Records that still need an admin: submitted (to check) and needs_correction. */
export function useReviewQueue() {
  return useQuery({
    queryKey: ["admin-review"],
    queryFn: async () => {
      const [logs, fuel, open] = await Promise.all([
        supabase
          .from("v_daily_logs")
          .select("*")
          .in("status", ["submitted", "needs_correction"])
          .order("log_date", { ascending: false })
          .limit(100),
        supabase
          .from("fuel_records")
          .select(
            "id, filled_at, litres, amount_inr, price_per_litre, odometer_km, pump_name, is_full_tank, payment_source, receipt_photo_path, status, edit_reason, vehicle:vehicles!fuel_records_vehicle_id_fkey(name), driver:profiles!fuel_records_driver_id_fkey(full_name)",
          )
          .in("status", ["submitted", "needs_correction"])
          .order("filled_at", { ascending: false })
          .limit(100),
        // Days started but not ended before yesterday: the driver forgot End Day.
        supabase
          .from("v_daily_logs")
          .select("*")
          .eq("status", "in_progress")
          .lt("log_date", istYesterday())
          .order("log_date", { ascending: false }),
      ]);
      if (logs.error) throw logs.error;
      if (fuel.error) throw fuel.error;
      if (open.error) throw open.error;
      return {
        logs: (logs.data ?? []) as LogRow[],
        fuel: (fuel.data ?? []) as unknown as FuelReviewRow[],
        forgotten: (open.data ?? []) as LogRow[],
      };
    },
  });
}

type ReviewArgs = {
  table: "daily_logs" | "fuel_records";
  id: string;
  status: "verified" | "needs_correction";
  reason?: string;
};

/** Admin marks a record verified, or sends it back with a reason. */
export function useReview() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ table, id, status, reason }: ReviewArgs) => {
      const { error } = await supabase
        .from(table)
        .update(
          status === "needs_correction" ? { status, edit_reason: reason ?? null } : { status },
        )
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin-review"] }),
        queryClient.invalidateQueries({ queryKey: ["admin-today"] }),
      ]),
  });
}
