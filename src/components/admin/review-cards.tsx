import { formatLogDate, istDate } from "../../lib/ist-date";
import { PhotoThumb } from "./photo-thumb";
import { ReviewActions } from "./review-actions";
import type { FuelReviewRow, LogRow } from "./use-admin-data";

const km = (n: number | null | undefined) => (n ?? 0).toLocaleString("en-IN");

function Badge({ tone, children }: { tone: "warn" | "info"; children: React.ReactNode }) {
  return (
    <span
      className={`rounded-full px-2 py-0.5 text-xs font-medium ${
        tone === "warn"
          ? "bg-destructive/10 text-destructive"
          : "bg-secondary text-secondary-foreground"
      }`}
    >
      {children}
    </span>
  );
}

export function LogReviewCard({ log, canReview }: { log: LogRow; canReview: boolean }) {
  const gap = log.gap_from_previous_km;
  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          {formatLogDate(log.log_date)} · {log.vehicle_name}
        </p>
        {log.status === "needs_correction" && <Badge tone="warn">Sent back</Badge>}
        {log.status === "in_progress" && <Badge tone="warn">End Day missing</Badge>}
      </div>
      <p className="text-sm text-muted-foreground">Driver: {log.driver_name}</p>
      <p>
        {km(log.start_km)} → {log.end_km !== null ? km(log.end_km) : "?"}{" "}
        <span className="font-semibold">({km(log.distance_km)} km)</span>
      </p>
      <div className="flex flex-wrap gap-2">
        {log.is_unusual_distance && <Badge tone="warn">Unusually long day</Badge>}
        {gap !== null && gap !== 0 && (
          <Badge tone="warn">
            {gap > 0
              ? `${km(gap)} km not logged since last day`
              : `Start is ${km(-gap)} km below last end`}
          </Badge>
        )}
      </div>
      {log.places && <p className="text-sm">📍 {log.places}</p>}
      {log.remarks && <p className="text-sm text-muted-foreground">“{log.remarks}”</p>}
      {log.status === "needs_correction" && log.edit_reason && (
        <p className="text-sm text-destructive">Reason: {log.edit_reason}</p>
      )}
      <div className="grid grid-cols-2 gap-2">
        <PhotoThumb path={log.start_photo_path} label="start photo" />
        <PhotoThumb path={log.end_photo_path} label="end photo" />
      </div>
      {(log.status === "submitted" || log.status === "needs_correction") && (
        <ReviewActions table="daily_logs" id={log.id} canReview={canReview} />
      )}
    </div>
  );
}

export function FuelReviewCard({ fuel, canReview }: { fuel: FuelReviewRow; canReview: boolean }) {
  return (
    <div className="space-y-3 rounded-xl border border-border p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          ⛽ {formatLogDate(istDate(new Date(fuel.filled_at)))} · {fuel.vehicle?.name}
        </p>
        {fuel.status === "needs_correction" && <Badge tone="warn">Sent back</Badge>}
      </div>
      <p className="text-sm text-muted-foreground">Driver: {fuel.driver?.full_name}</p>
      <p>
        {Number(fuel.litres)} L · ₹{Number(fuel.amount_inr).toLocaleString("en-IN")}{" "}
        <span className="text-sm text-muted-foreground">
          (₹{Number(fuel.price_per_litre).toFixed(2)}/L)
        </span>
      </p>
      <p className="text-sm">
        Odometer {km(fuel.odometer_km)} km{fuel.pump_name ? ` · ${fuel.pump_name}` : ""}
      </p>
      <div className="flex flex-wrap gap-2">
        <Badge tone="info">{fuel.is_full_tank ? "Full tank" : "Partial fill"}</Badge>
        <Badge tone="info">
          {fuel.payment_source === "driver_cash" ? "Driver's cash" : "Owner paid"}
        </Badge>
      </div>
      {fuel.status === "needs_correction" && fuel.edit_reason && (
        <p className="text-sm text-destructive">Reason: {fuel.edit_reason}</p>
      )}
      <PhotoThumb path={fuel.receipt_photo_path} label="receipt" />
      {(fuel.status === "submitted" || fuel.status === "needs_correction") && (
        <ReviewActions table="fuel_records" id={fuel.id} canReview={canReview} />
      )}
    </div>
  );
}
