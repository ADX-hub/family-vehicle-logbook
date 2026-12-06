import { useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { L, statusLabel } from "../../lib/driver-labels";
import { cleanDecimal, filledAtFor, pricePerLitre, validateFuel } from "../../lib/fuel";
import { formatLogDate, istDate } from "../../lib/ist-date";
import { uploadPhoto } from "../../lib/photo";
import { explainSaveError } from "../../lib/start-day";
import { CorrectionRequest } from "./correction-request";
import { PhotoPicker } from "./photo-picker";
import { useRecentFuel } from "./use-driver-day";

type Props = {
  userId: string;
  vehicleId: string;
  yesterday: string;
  tankCapacity: number | null;
  lastReading: number | null;
};

const inputClass =
  "h-12 w-full rounded-lg border border-input bg-background px-3 text-lg text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";

export function FuelSection(props: Props) {
  const [open, setOpen] = useState(false);
  const recent = useRecentFuel(props.vehicleId);

  return (
    <div className="space-y-3">
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-14 w-full rounded-lg border-2 border-primary bg-background text-lg font-semibold text-primary"
        >
          ⛽ {L.addFuel}
        </button>
      )}
      {open && <FuelForm {...props} onDone={() => setOpen(false)} />}

      {recent.data && recent.data.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-sm font-medium text-muted-foreground">{L.recentFuel}</h2>
          {recent.data.map((f) => (
            <div key={f.id} className="space-y-2 rounded-lg border border-border px-3 py-2 text-sm">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <p className="font-medium text-foreground">
                    {Number(f.litres)} L · ₹{Number(f.amount_inr).toLocaleString("en-IN")}
                    {f.is_full_tank && " · Full"}
                  </p>
                  <p className="text-muted-foreground">
                    {formatLogDate(istDate(new Date(f.filled_at)))} ·{" "}
                    {f.odometer_km.toLocaleString("en-IN")} km
                  </p>
                </div>
                <span className="rounded-full bg-secondary px-2 py-1 text-xs text-secondary-foreground">
                  {statusLabel(f.status)}
                </span>
              </div>
              {f.status === "needs_correction" && f.edit_reason && (
                <p className="text-destructive">⚠️ {f.edit_reason}</p>
              )}
              {(f.status === "needs_correction" || f.status === "submitted") && (
                <CorrectionRequest
                  table="fuel_records"
                  targetId={f.id}
                  fields={[
                    { key: "litres", label: L.litres, current: Number(f.litres) },
                    { key: "amount_inr", label: L.amount, current: Number(f.amount_inr) },
                    { key: "odometer_km", label: L.odometer, current: f.odometer_km },
                  ]}
                />
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function FuelForm({
  userId,
  vehicleId,
  yesterday,
  tankCapacity,
  lastReading,
  onDone,
}: Props & { onDone: () => void }) {
  const queryClient = useQueryClient();
  const [day, setDay] = useState<"today" | "yesterday">("today");
  const [litres, setLitres] = useState("");
  const [amount, setAmount] = useState("");
  const [odometer, setOdometer] = useState("");
  const [pump, setPump] = useState("");
  const [fullTank, setFullTank] = useState(false);
  const [source, setSource] = useState<"driver_cash" | "owner_direct">("driver_cash");
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const price = pricePerLitre(litres, amount);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validateFuel({ litres, amount, odometer, hasPhoto: !!photo, tankCapacity });
    if (problem) return setError(problem);

    setSaving(true);
    setError(null);
    try {
      const path = await uploadPhoto(userId, photo!);
      const { error: insertError } = await supabase.from("fuel_records").insert({
        vehicle_id: vehicleId,
        driver_id: userId,
        filled_at: filledAtFor(day, yesterday),
        odometer_km: Number(odometer),
        litres: Number(litres),
        amount_inr: Number(amount),
        price_per_litre: price!,
        pump_name: pump.trim() ? pump.trim().slice(0, 80) : null,
        receipt_photo_path: path,
        is_full_tank: fullTank,
        payment_source: source,
      });
      if (insertError) throw insertError;
      await queryClient.invalidateQueries({ queryKey: ["recent-fuel", vehicleId] });
      onDone();
    } catch (err) {
      setError(explainSaveError(err).message);
    } finally {
      setSaving(false);
    }
  }

  const toggle = (active: boolean) =>
    `rounded-lg border px-3 py-2 text-sm font-medium ${
      active
        ? "border-primary bg-primary text-primary-foreground"
        : "border-input bg-background text-foreground"
    }`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4 rounded-xl border border-border p-4">
      <h2 className="text-xl font-semibold text-foreground">⛽ {L.addFuel}</h2>

      <div className="grid grid-cols-2 gap-2">
        <button type="button" className={toggle(day === "today")} onClick={() => setDay("today")}>
          {L.today}
        </button>
        <button
          type="button"
          className={toggle(day === "yesterday")}
          onClick={() => setDay("yesterday")}
        >
          {L.yesterday}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <label className="space-y-1 text-sm font-medium text-foreground">
          <span>{L.litres}</span>
          <input
            inputMode="decimal"
            value={litres}
            onChange={(e) => setLitres(cleanDecimal(e.target.value))}
            className={inputClass}
          />
        </label>
        <label className="space-y-1 text-sm font-medium text-foreground">
          <span>{L.amount}</span>
          <input
            inputMode="decimal"
            value={amount}
            onChange={(e) => setAmount(cleanDecimal(e.target.value))}
            className={inputClass}
          />
        </label>
      </div>
      {price !== null && (
        <p className="text-sm text-muted-foreground">
          {L.pricePerLitre}: ₹{price.toFixed(2)}
        </p>
      )}

      <label className="block space-y-1 text-sm font-medium text-foreground">
        <span>{L.odometer}</span>
        <input
          inputMode="numeric"
          pattern="[0-9]*"
          value={odometer}
          onChange={(e) => setOdometer(e.target.value.replace(/\D/g, "").slice(0, 7))}
          className={inputClass}
        />
        {lastReading !== null && (
          <span className="block text-xs font-normal text-muted-foreground">
            {L.lastReading}: {lastReading.toLocaleString("en-IN")} km
          </span>
        )}
      </label>

      <label className="block space-y-1 text-sm font-medium text-foreground">
        <span>{L.pumpName}</span>
        <input
          value={pump}
          maxLength={80}
          onChange={(e) => setPump(e.target.value)}
          className={inputClass}
        />
      </label>

      <label className="flex items-start gap-3 rounded-lg border border-input p-3">
        <input
          type="checkbox"
          checked={fullTank}
          onChange={(e) => setFullTank(e.target.checked)}
          className="mt-1 h-5 w-5"
        />
        <span>
          <span className="block font-medium text-foreground">{L.fullTank}</span>
          <span className="block text-xs text-muted-foreground">{L.fullTankHint}</span>
        </span>
      </label>

      <div className="grid grid-cols-1 gap-2">
        <button
          type="button"
          className={toggle(source === "driver_cash")}
          onClick={() => setSource("driver_cash")}
        >
          {L.paidFromMyCash}
        </button>
        <button
          type="button"
          className={toggle(source === "owner_direct")}
          onClick={() => setSource("owner_direct")}
        >
          {L.ownerPaid}
        </button>
      </div>

      <PhotoPicker photo={photo} onChange={setPhoto} label={L.receiptPhoto} alt="Fuel receipt" />

      {error && (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onDone}
          disabled={saving}
          className="h-14 rounded-lg border border-input text-sm font-medium"
        >
          {L.cancel}
        </button>
        <button
          type="submit"
          disabled={saving}
          className="col-span-2 h-14 rounded-lg bg-primary text-lg font-semibold text-primary-foreground disabled:opacity-60"
        >
          {saving ? "…" : L.submit}
        </button>
      </div>
    </form>
  );
}
