import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { L } from "../../lib/driver-labels";
import { formatLogDate } from "../../lib/ist-date";
import { uploadPhoto } from "../../lib/photo";
import { explainSaveError, validateStartDay } from "../../lib/start-day";

type Props = {
  userId: string;
  vehicleId: string;
  today: string;
  yesterday: string;
  allowYesterday: boolean;
  lastReading: number | null;
};

const draftKey = (vehicleId: string) => `start-day-draft:${vehicleId}`;

function readDraft(vehicleId: string): string {
  try {
    return localStorage.getItem(draftKey(vehicleId)) ?? "";
  } catch {
    return "";
  }
}

function writeDraft(vehicleId: string, km: string) {
  try {
    if (km) localStorage.setItem(draftKey(vehicleId), km);
    else localStorage.removeItem(draftKey(vehicleId));
  } catch {
    // Storage blocked: the form still works, it just won't remember the km.
  }
}

export function StartDayForm({
  userId,
  vehicleId,
  today,
  yesterday,
  allowYesterday,
  lastReading,
}: Props) {
  const queryClient = useQueryClient();
  const fileInput = useRef<HTMLInputElement>(null);
  const [logDate, setLogDate] = useState(today);
  const [km, setKm] = useState(() => readDraft(vehicleId));
  const [photo, setPhoto] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => writeDraft(vehicleId, km), [vehicleId, km]);
  useEffect(() => {
    if (!photo) return setPreview(null);
    const url = URL.createObjectURL(photo);
    setPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [photo]);

  const kmNumber = Number(km);
  const belowLast = lastReading !== null && km !== "" && kmNumber < lastReading;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validateStartDay({ km, hasPhoto: !!photo });
    if (problem) return setError(problem);

    setSaving(true);
    setError(null);
    try {
      const path = await uploadPhoto(userId, photo!);
      const { error: insertError } = await supabase.from("daily_logs").insert({
        vehicle_id: vehicleId,
        driver_id: userId,
        log_date: logDate,
        start_km: kmNumber,
        start_photo_path: path,
      });
      if (insertError) throw insertError;
      writeDraft(vehicleId, "");
      await queryClient.invalidateQueries({ queryKey: ["recent-days", vehicleId] });
    } catch (err) {
      setError(explainSaveError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 rounded-xl border border-border p-4">
      <h2 className="text-xl font-semibold text-foreground">{L.startDay}</h2>

      {allowYesterday && (
        <div className="grid grid-cols-2 gap-2" role="radiogroup">
          {[
            { value: today, label: L.today },
            { value: yesterday, label: L.yesterday },
          ].map((opt) => (
            <button
              key={opt.value}
              type="button"
              role="radio"
              aria-checked={logDate === opt.value}
              onClick={() => setLogDate(opt.value)}
              className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                logDate === opt.value
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-input bg-background text-foreground"
              }`}
            >
              {opt.label}
              <span className="block text-xs opacity-80">{formatLogDate(opt.value)}</span>
            </button>
          ))}
        </div>
      )}
      {!allowYesterday && (
        <p className="text-sm text-muted-foreground">
          {L.today}: {formatLogDate(today)}
        </p>
      )}

      <div className="space-y-2">
        <label htmlFor="start-km" className="text-sm font-medium text-foreground">
          {L.odometer}
        </label>
        <input
          id="start-km"
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={km}
          onChange={(e) => setKm(e.target.value.replace(/\D/g, "").slice(0, 7))}
          className="h-14 w-full rounded-lg border border-input bg-background px-3 text-2xl tracking-wider text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {lastReading !== null && (
          <p className={`text-sm ${belowLast ? "text-destructive" : "text-muted-foreground"}`}>
            {L.lastReading}: {lastReading.toLocaleString("en-IN")} km
          </p>
        )}
      </div>

      <div className="space-y-2">
        <input
          ref={fileInput}
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => setPhoto(e.target.files?.[0] ?? null)}
        />
        {preview && (
          <img
            src={preview}
            alt="Odometer photo"
            className="max-h-64 w-full rounded-lg object-contain bg-muted"
          />
        )}
        <button
          type="button"
          onClick={() => fileInput.current?.click()}
          className="inline-flex h-12 w-full items-center justify-center rounded-lg border border-input bg-background px-4 text-base font-medium text-foreground"
        >
          📷 {photo ? L.retakePhoto : L.takePhoto}
        </button>
      </div>

      {error && (
        <p
          className="rounded-lg border border-destructive/30 bg-destructive/5 px-4 py-3 text-sm text-destructive"
          role="alert"
        >
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={saving}
        className="inline-flex h-14 w-full items-center justify-center rounded-lg bg-primary px-4 text-lg font-semibold text-primary-foreground disabled:opacity-60"
      >
        {saving ? "…" : L.submit}
      </button>
    </form>
  );
}
