import { useEffect, useState, type FormEvent } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { L } from "../../lib/driver-labels";
import { cleanPlaces, validateEndDay } from "../../lib/end-day";
import { uploadPhoto } from "../../lib/photo";
import { dteValue, explainSaveError, validateDte } from "../../lib/start-day";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { TablesUpdate } from "../../integrations/supabase/types";
import { DteInput } from "./dte-input";
import { PhotoPicker } from "./photo-picker";
import { useRecentPlaces, type DayLog } from "./use-driver-day";

type Draft = { km: string; dte: string; places: string[]; remarks: string };
const draftKey = (logId: string) => `end-day-draft:${logId}`;

function readDraft(logId: string): Draft {
  try {
    const raw = localStorage.getItem(draftKey(logId));
    if (raw) {
      const d = JSON.parse(raw) as Partial<Draft>;
      return {
        km: typeof d.km === "string" ? d.km : "",
        dte: typeof d.dte === "string" ? d.dte : "",
        places: Array.isArray(d.places) && d.places.length ? d.places.map(String) : [""],
        remarks: typeof d.remarks === "string" ? d.remarks : "",
      };
    }
  } catch {
    // Storage blocked or damaged: start fresh.
  }
  return { km: "", dte: "", places: [""], remarks: "" };
}

function writeDraft(logId: string, draft: Draft | null) {
  try {
    if (draft) localStorage.setItem(draftKey(logId), JSON.stringify(draft));
    else localStorage.removeItem(draftKey(logId));
  } catch {
    // Storage blocked: the form still works, it just won't remember.
  }
}

type Props = {
  log: DayLog;
  userId: string;
  vehicleId: string;
  dailyKmAlert: number;
  onCancel: () => void;
};

export function EndDayForm({ log, userId, vehicleId, dailyKmAlert, onCancel }: Props) {
  const queryClient = useQueryClient();
  const suggestions = useRecentPlaces();
  const [draft, setDraft] = useState<Draft>(() => readDraft(log.id));
  const [photo, setPhoto] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => writeDraft(log.id, draft), [log.id, draft]);

  const distance = draft.km !== "" ? Number(draft.km) - log.start_km : null;
  const listId = `places-${log.id}`;

  function setPlace(i: number, value: string) {
    setDraft((d) => ({ ...d, places: d.places.map((p, j) => (j === i ? value.slice(0, 80) : p)) }));
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const problem = validateEndDay({
      startKm: log.start_km,
      km: draft.km,
      hasPhoto: !!photo,
      places: draft.places,
    });
    const problem2 = problem ?? validateDte(draft.dte);
    if (problem2) return setError(problem2);

    setSaving(true);
    setError(null);
    try {
      const path = await uploadPhoto(userId, photo!);
      const dte = dteValue(draft.dte);
      if (dte !== null) {
        // end_dte_km is added by SQL script 4; set it while the day is still open.
        const patch: TablesUpdate<"daily_logs"> & { end_dte_km: number } = { end_dte_km: dte };
        const { error: dteError } = await (supabase as unknown as SupabaseClient)
          .from("daily_logs")
          .update(patch)
          .eq("id", log.id);
        if (dteError) throw dteError;
      }
      const remarks = draft.remarks.trim();
      const { error: rpcError } = await supabase.rpc("end_day", {
        p_log_id: log.id,
        p_end_km: Number(draft.km),
        p_end_photo_path: path,
        p_places: cleanPlaces(draft.places),
        ...(remarks ? { p_remarks: remarks.slice(0, 500) } : {}),
      });
      if (rpcError) throw rpcError;
      writeDraft(log.id, null);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["recent-days", vehicleId] }),
        queryClient.invalidateQueries({ queryKey: ["recent-places"] }),
      ]);
    } catch (err) {
      setError(explainSaveError(err).message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-5 border-t border-border pt-4">
      <h3 className="text-lg font-semibold text-foreground">{L.endDay}</h3>

      <div className="space-y-2">
        <label htmlFor={`end-km-${log.id}`} className="text-sm font-medium text-foreground">
          {L.odometer}
        </label>
        <input
          id={`end-km-${log.id}`}
          inputMode="numeric"
          pattern="[0-9]*"
          autoComplete="off"
          value={draft.km}
          onChange={(e) =>
            setDraft((d) => ({ ...d, km: e.target.value.replace(/\D/g, "").slice(0, 7) }))
          }
          className="h-14 w-full rounded-lg border border-input bg-background px-3 text-2xl tracking-wider text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
        {distance !== null && (
          <p
            className={`text-sm ${
              distance < 0 || distance > dailyKmAlert ? "text-destructive" : "text-muted-foreground"
            }`}
          >
            {L.distanceToday}: {distance.toLocaleString("en-IN")} km
            {distance > dailyKmAlert && " ⚠️"}
          </p>
        )}
      </div>

      <DteInput
        id={`end-dte-${log.id}`}
        value={draft.dte}
        onChange={(v) => setDraft((d) => ({ ...d, dte: v }))}
      />

      <PhotoPicker photo={photo} onChange={setPhoto} />

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium text-foreground">{L.placesVisited}</legend>
        <datalist id={listId}>
          {(suggestions.data ?? []).map((p) => (
            <option key={p} value={p} />
          ))}
        </datalist>
        {draft.places.map((place, i) => (
          <div key={i} className="flex items-center gap-2">
            <span className="w-6 text-right text-sm text-muted-foreground">{i + 1}.</span>
            <input
              list={listId}
              value={place}
              onChange={(e) => setPlace(i, e.target.value)}
              className="h-12 flex-1 rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            />
            {draft.places.length > 1 && (
              <button
                type="button"
                aria-label={L.remove}
                onClick={() =>
                  setDraft((d) => ({ ...d, places: d.places.filter((_, j) => j !== i) }))
                }
                className="h-12 w-12 rounded-lg border border-input text-lg text-muted-foreground"
              >
                ✕
              </button>
            )}
          </div>
        ))}
        {draft.places.length < 30 && (
          <button
            type="button"
            onClick={() => setDraft((d) => ({ ...d, places: [...d.places, ""] }))}
            className="h-11 w-full rounded-lg border border-dashed border-input text-sm font-medium text-foreground"
          >
            + {L.addPlace}
          </button>
        )}
      </fieldset>

      <div className="space-y-2">
        <label htmlFor={`remarks-${log.id}`} className="text-sm font-medium text-foreground">
          {L.remarks}
        </label>
        <textarea
          id={`remarks-${log.id}`}
          rows={2}
          maxLength={500}
          value={draft.remarks}
          onChange={(e) => setDraft((d) => ({ ...d, remarks: e.target.value }))}
          className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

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
          onClick={onCancel}
          disabled={saving}
          className="h-14 rounded-lg border border-input bg-background text-sm font-medium text-foreground"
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
