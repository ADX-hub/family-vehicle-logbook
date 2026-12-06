import { useState } from "react";

import { L, statusLabel } from "../../lib/driver-labels";
import { formatLogDate } from "../../lib/ist-date";
import { CorrectionRequest } from "./correction-request";
import { EndDayForm } from "./end-day-form";
import type { DayLog } from "./use-driver-day";

type Props = {
  log: DayLog;
  isToday: boolean;
  userId: string;
  vehicleId: string;
  dailyKmAlert: number;
};

export function DayCard({ log, isToday, userId, vehicleId, dailyKmAlert }: Props) {
  const [ending, setEnding] = useState(false);

  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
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
      {log.status === "needs_correction" && log.edit_reason && (
        <p className="text-sm text-destructive">⚠️ {log.edit_reason}</p>
      )}
      {(log.status === "needs_correction" || log.status === "submitted") && (
        <CorrectionRequest
          table="daily_logs"
          targetId={log.id}
          fields={[
            { key: "start_km", label: L.startKm, current: log.start_km },
            { key: "end_km", label: L.endKm, current: log.end_km },
          ]}
        />
      )}
      {log.status === "in_progress" && !ending && (
        <button
          type="button"
          onClick={() => setEnding(true)}
          className="h-14 w-full rounded-lg bg-primary text-lg font-semibold text-primary-foreground"
        >
          {L.endDay}
        </button>
      )}
      {log.status === "in_progress" && ending && (
        <EndDayForm
          log={log}
          userId={userId}
          vehicleId={vehicleId}
          dailyKmAlert={dailyKmAlert}
          onCancel={() => setEnding(false)}
        />
      )}
    </div>
  );
}
