import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { buildProposed, validateRequest, type TargetTable } from "../../lib/corrections";
import { L } from "../../lib/driver-labels";

type MyRequest = {
  target_id: string;
  status: "pending" | "approved" | "rejected";
  review_note: string | null;
};

/** The driver's latest request per record (Row Level Security returns only their own). */
export function useMyRequests() {
  return useQuery({
    queryKey: ["my-requests"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("correction_requests")
        .select("target_id, status, review_note, created_at")
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      const latest = new Map<string, MyRequest>();
      for (const r of data ?? [])
        if (!latest.has(r.target_id)) latest.set(r.target_id, r as MyRequest);
      return latest;
    },
  });
}

type Field = { key: string; label: string; current: number | null };

export function CorrectionRequest({
  table,
  targetId,
  fields,
}: {
  table: TargetTable;
  targetId: string;
  fields: Field[];
}) {
  const queryClient = useQueryClient();
  const requests = useMyRequests();
  const [open, setOpen] = useState(false);
  const [typed, setTyped] = useState<Record<string, string>>({});
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const latest = requests.data?.get(targetId);
  if (latest?.status === "pending") {
    return <p className="rounded-lg bg-muted/60 px-3 py-2 text-sm">⏳ {L.requestSent}</p>;
  }

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const problem = validateRequest(reason);
    if (problem) return setError(problem);
    setSaving(true);
    setError(null);
    const proposed = buildProposed(table, typed);
    const { error: insertError } = await supabase.from("correction_requests").insert({
      target_table: table,
      target_id: targetId,
      reason: reason.trim(),
      proposed_changes: Object.keys(proposed).length ? proposed : null,
    });
    setSaving(false);
    if (insertError) return setError(insertError.message);
    setOpen(false);
    await queryClient.invalidateQueries({ queryKey: ["my-requests"] });
  }

  return (
    <div className="space-y-2">
      {latest?.status === "rejected" && (
        <p className="text-sm text-destructive">
          {L.requestRejected}
          {latest.review_note ? `: ${latest.review_note}` : ""}
        </p>
      )}
      {!open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="h-11 w-full rounded-lg border border-input text-sm font-medium"
        >
          ✏️ {L.requestCorrection}
        </button>
      )}
      {open && (
        <form onSubmit={handleSubmit} className="space-y-3 rounded-lg border border-border p-3">
          <p className="text-xs text-muted-foreground">{L.correctValueHint}</p>
          <div className="grid grid-cols-2 gap-2">
            {fields.map((f) => (
              <label key={f.key} className="space-y-1 text-xs font-medium">
                <span>{f.label}</span>
                <input
                  inputMode="decimal"
                  placeholder={f.current !== null ? String(f.current) : ""}
                  value={typed[f.key] ?? ""}
                  onChange={(e) =>
                    setTyped((t) => ({
                      ...t,
                      [f.key]: e.target.value.replace(/[^\d.]/g, "").slice(0, 9),
                    }))
                  }
                  className="h-11 w-full rounded-lg border border-input bg-background px-3 text-base"
                />
              </label>
            ))}
          </div>
          <label className="block space-y-1 text-xs font-medium">
            <span>{L.reason}</span>
            <textarea
              rows={2}
              maxLength={500}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="w-full rounded-lg border border-input bg-background px-3 py-2 text-base"
            />
          </label>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <div className="grid grid-cols-3 gap-2">
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="h-11 rounded-lg border border-input text-xs"
            >
              {L.cancel}
            </button>
            <button
              type="submit"
              disabled={saving}
              className="col-span-2 h-11 rounded-lg bg-primary text-sm font-semibold text-primary-foreground disabled:opacity-50"
            >
              {saving ? "…" : L.submit}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
