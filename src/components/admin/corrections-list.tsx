import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { changesToApply, FIELD_LABEL, type TargetTable } from "../../lib/corrections";
import { formatLogDate, istDate } from "../../lib/ist-date";

type Target = { title: string; current: Record<string, number | null> };

function useCorrections() {
  return useQuery({
    queryKey: ["admin-corrections"],
    queryFn: async () => {
      const { data: requests, error } = await supabase
        .from("correction_requests")
        .select("id, target_table, target_id, reason, proposed_changes, created_at, requested_by")
        .eq("status", "pending")
        .order("created_at");
      if (error) throw error;
      const reqs = requests ?? [];
      const logIds = reqs.filter((r) => r.target_table === "daily_logs").map((r) => r.target_id);
      const fuelIds = reqs.filter((r) => r.target_table === "fuel_records").map((r) => r.target_id);
      const [logs, fuel, people] = await Promise.all([
        logIds.length
          ? supabase
              .from("v_daily_logs")
              .select("id, log_date, vehicle_name, start_km, end_km")
              .in("id", logIds)
          : Promise.resolve({ data: [], error: null }),
        fuelIds.length
          ? supabase
              .from("fuel_records")
              .select(
                "id, filled_at, litres, amount_inr, odometer_km, vehicle:vehicles!fuel_records_vehicle_id_fkey(name)",
              )
              .in("id", fuelIds)
          : Promise.resolve({ data: [], error: null }),
        supabase.from("profiles").select("id, full_name"),
      ]);
      for (const r of [logs, fuel, people]) if (r.error) throw r.error;
      const targets = new Map<string, Target>();
      for (const l of logs.data ?? []) {
        targets.set(l.id ?? "", {
          title: `${formatLogDate(l.log_date ?? "")} · ${l.vehicle_name} · daily log`,
          current: { start_km: l.start_km, end_km: l.end_km },
        });
      }
      for (const f of (fuel.data ?? []) as unknown as {
        id: string;
        filled_at: string;
        litres: number;
        amount_inr: number;
        odometer_km: number;
        vehicle: { name: string } | null;
      }[]) {
        targets.set(f.id, {
          title: `${formatLogDate(istDate(new Date(f.filled_at)))} · ${f.vehicle?.name ?? ""} · fuel`,
          current: {
            litres: Number(f.litres),
            amount_inr: Number(f.amount_inr),
            odometer_km: f.odometer_km,
          },
        });
      }
      const names = new Map((people.data ?? []).map((p) => [p.id, p.full_name]));
      return reqs.map((r) => ({
        ...r,
        target_table: r.target_table as TargetTable,
        requester: names.get(r.requested_by) ?? "Someone",
        target: targets.get(r.target_id) ?? null,
      }));
    },
  });
}

export function CorrectionsList({ userId, canReview }: { userId: string; canReview: boolean }) {
  const corrections = useCorrections();
  if (!corrections.data || corrections.data.length === 0) return null;

  return (
    <div className="space-y-3">
      <h2 className="text-lg font-semibold">
        Correction requests{" "}
        <span className="text-muted-foreground">({corrections.data.length})</span>
      </h2>
      {corrections.data.map((r) => (
        <div key={r.id} className="space-y-2 rounded-xl border-2 border-amber-400/60 p-4 text-sm">
          <p className="font-semibold">✏️ {r.target?.title ?? "Record not found"}</p>
          <p className="text-muted-foreground">From {r.requester}</p>
          <p>“{r.reason}”</p>
          {r.proposed_changes && typeof r.proposed_changes === "object" && (
            <ul className="space-y-1">
              {Object.entries(r.proposed_changes as Record<string, unknown>).map(([k, v]) => (
                <li key={k}>
                  {FIELD_LABEL[k] ?? k}:{" "}
                  <s className="text-muted-foreground">{String(r.target?.current[k] ?? "–")}</s> →{" "}
                  <span className="font-semibold">{String(v)}</span>
                </li>
              ))}
            </ul>
          )}
          {canReview && r.target && (
            <Decide
              requestId={r.id}
              table={r.target_table}
              targetId={r.target_id}
              reason={r.reason}
              proposed={r.proposed_changes}
              current={r.target.current}
              userId={userId}
            />
          )}
        </div>
      ))}
    </div>
  );
}

function Decide(props: {
  requestId: string;
  table: TargetTable;
  targetId: string;
  reason: string;
  proposed: unknown;
  current: Record<string, number | null>;
  userId: string;
}) {
  const queryClient = useQueryClient();
  const [rejecting, setRejecting] = useState(false);
  const [note, setNote] = useState("");

  const decide = useMutation({
    mutationFn: async (approve: boolean) => {
      if (approve) {
        const changes = changesToApply(props.table, props.proposed, {
          litres: props.current["litres"],
          amount_inr: props.current["amount_inr"],
        });
        const { error } = await supabase
          .from(props.table)
          .update({
            ...changes,
            status: "verified",
            edit_reason: `Corrected on request: ${props.reason}`.slice(0, 500),
          })
          .eq("id", props.targetId);
        if (error) throw error;
      }
      const { error } = await supabase
        .from("correction_requests")
        .update({
          status: approve ? "approved" : "rejected",
          reviewed_by: props.userId,
          reviewed_at: new Date().toISOString(),
          review_note: approve ? null : note.trim() || null,
        })
        .eq("id", props.requestId);
      if (error) throw error;
    },
    onSuccess: () =>
      Promise.all(
        ["admin-corrections", "admin-review", "admin-today", "admin-monthly"].map((k) =>
          queryClient.invalidateQueries({ queryKey: [k] }),
        ),
      ),
  });

  if (rejecting) {
    return (
      <div className="space-y-2">
        <input
          placeholder="Why? (the driver will see this)"
          maxLength={300}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          className="h-11 w-full rounded-lg border border-input bg-background px-3"
        />
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setRejecting(false)}
            className="h-11 rounded-lg border border-input"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={decide.isPending}
            onClick={() => decide.mutate(false)}
            className="h-11 rounded-lg bg-destructive font-semibold text-white disabled:opacity-50"
          >
            Reject
          </button>
        </div>
        {decide.error && <p className="text-destructive">{decide.error.message}</p>}
      </div>
    );
  }
  return (
    <div className="space-y-2">
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => setRejecting(true)}
          className="h-11 rounded-lg border border-input font-medium"
        >
          Reject
        </button>
        <button
          type="button"
          disabled={decide.isPending}
          onClick={() => decide.mutate(true)}
          className="h-11 rounded-lg bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          {decide.isPending ? "…" : "✓ Apply & verify"}
        </button>
      </div>
      {decide.error && <p className="text-destructive">{decide.error.message}</p>}
    </div>
  );
}
