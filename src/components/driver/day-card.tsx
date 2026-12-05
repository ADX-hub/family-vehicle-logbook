import { L, statusLabel } from "../../lib/driver-labels";
import { formatLogDate } from "../../lib/ist-date";
import type { DayLog } from "./use-driver-day";

export function DayCard({ log, isToday }: { log: DayLog; isToday: boolean }) {
  return (
    <div className="space-y-2 rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold text-foreground">
          {isToday ? L.today : L.yesterday}{" "}
          <span className="font-normal text-muted-foreground">{formatLogDate(log.log_date)}</span>
        </p>
        <span className="rounded-full bg-secondary px-3 py-1 text-xs font-medium text-secondary-foreground">
          {statusLabel(log.status)}
        </span>
      </div>
      <p className="text-foreground">
        {L.startKm}: <span className="font-semibold">{log.start_km.toLocaleString("en-IN")}</span>
        {log.end_km !== null && (
          <>
            {" "}
            → {log.end_km.toLocaleString("en-IN")} (
            {(log.end_km - log.start_km).toLocaleString("en-IN")} km)
          </>
        )}
      </p>
      {log.status === "in_progress" && (
        <p className="text-sm text-muted-foreground">{L.endDay}: coming next</p>
      )}
    </div>
  );
}
