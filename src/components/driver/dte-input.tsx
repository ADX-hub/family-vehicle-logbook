import { L } from "../../lib/driver-labels";

/** Optional "distance to empty" reading from the dashboard, used for mileage. */
export function DteInput({
  id,
  value,
  onChange,
}: {
  id: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm font-medium text-foreground">
        {L.dte}
      </label>
      <input
        id={id}
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="off"
        value={value}
        onChange={(e) => onChange(e.target.value.replace(/\D/g, "").slice(0, 4))}
        className="h-12 w-full rounded-lg border border-input bg-background px-3 text-xl tracking-wider text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
      />
      <p className="text-xs text-muted-foreground">{L.dteHint}</p>
    </div>
  );
}
