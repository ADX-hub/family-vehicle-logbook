import { useQuery } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { istDate, istYesterday } from "../../lib/ist-date";
import type { RecordStatus } from "../../lib/driver-labels";

export type DriverVehicle = { id: string; name: string; daily_km_alert: number };
export type DayLog = {
  id: string;
  log_date: string;
  start_km: number;
  end_km: number | null;
  status: RecordStatus;
};

/** Vehicles this driver may log for. Row Level Security returns only assigned vehicles. */
export function useMyVehicles() {
  return useQuery({
    queryKey: ["my-vehicles"],
    queryFn: async (): Promise<DriverVehicle[]> => {
      const { data, error } = await supabase
        .from("vehicles")
        .select("id, name, daily_km_alert")
        .eq("is_active", true)
        .order("name");
      if (error) throw error;
      return data ?? [];
    },
  });
}

/** Today's and yesterday's logs for one vehicle, plus the latest known reading. */
export function useRecentDays(vehicleId: string | undefined) {
  return useQuery({
    queryKey: ["recent-days", vehicleId],
    enabled: !!vehicleId,
    queryFn: async () => {
      const yesterday = istYesterday();
      const [recent, last] = await Promise.all([
        supabase
          .from("daily_logs")
          .select("id, log_date, start_km, end_km, status")
          .eq("vehicle_id", vehicleId!)
          .gte("log_date", yesterday)
          .order("log_date", { ascending: false }),
        supabase
          .from("daily_logs")
          .select("start_km, end_km")
          .eq("vehicle_id", vehicleId!)
          .order("log_date", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      if (recent.error) throw recent.error;
      if (last.error) throw last.error;
      const logs = (recent.data ?? []) as DayLog[];
      const today = istDate();
      return {
        today,
        yesterday,
        todayLog: logs.find((l) => l.log_date === today) ?? null,
        yesterdayLog: logs.find((l) => l.log_date === yesterday) ?? null,
        lastReading: last.data ? (last.data.end_km ?? last.data.start_km) : null,
      };
    },
  });
}

/** Places this driver used recently, most used first, for quick suggestions. */
export function useRecentPlaces() {
  return useQuery({
    queryKey: ["recent-places"],
    staleTime: 5 * 60 * 1000,
    queryFn: async (): Promise<string[]> => {
      const { data, error } = await supabase
        .from("daily_log_locations")
        .select("place_name")
        .order("id")
        .limit(500);
      if (error) throw error;
      const counts = new Map<string, number>();
      for (const row of data ?? []) {
        counts.set(row.place_name, (counts.get(row.place_name) ?? 0) + 1);
      }
      return [...counts.entries()]
        .sort((a, b) => b[1] - a[1])
        .map(([name]) => name)
        .slice(0, 40);
    },
  });
}
