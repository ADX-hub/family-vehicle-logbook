import { useState, type FormEvent } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { cleanDecimal } from "../../lib/fuel";
import { formatLogDate, istDate } from "../../lib/ist-date";
import { balanceText, monthLabel, rupees } from "../../lib/money";

type Mode = "cash" | "upi" | "bank" | "other";

function useMoney() {
  return useQuery({
    queryKey: ["admin-money"],
    queryFn: async () => {
      const [money, advances, people, assignments] = await Promise.all([
        supabase.from("v_fuel_money").select("*").order("month", { ascending: false }),
        supabase
          .from("fuel_advances")
          .select("id, driver_id, given_on, amount_inr, mode, notes, acknowledged_at")
          .order("given_on", { ascending: false })
          .limit(20),
        supabase.from("profiles").select("id, full_name"),
        supabase.from("vehicle_drivers").select("vehicle_id, driver_id, vehicles(name)"),
      ]);
      for (const r of [money, advances, people, assignments]) if (r.error) throw r.error;
      const names = new Map((people.data ?? []).map((p) => [p.id, p.full_name]));
      return {
        money: money.data ?? [],
        advances: advances.data ?? [],
        names,
        assignments: (assignments.data ?? []).map((a) => ({
          vehicle_id: a.vehicle_id,
          driver_id: a.driver_id,
          label: `${names.get(a.driver_id) ?? "Driver"} · ${(a.vehicles as { name: string } | null)?.name ?? ""}`,
        })),
      };
    },
  });
}

export function MoneyTab({ canEdit }: { canEdit: boolean }) {
  const data = useMoney();
  const [giving, setGiving] = useState(false);

  if (data.isLoading) return <p className="text-muted-foreground">Loading…</p>;
  if (data.error || !data.data)
    return <p className="text-destructive">Could not load money records. Please refresh.</p>;
  const { money, advances, names, assignments } = data.data;

  return (
    <div className="space-y-5">
      {canEdit && !giving && (
        <button
          type="button"
          onClick={() => setGiving(true)}
          className="h-12 w-full rounded-lg bg-primary text-base font-semibold text-primary-foreground"
        >
          + Record money given to driver
        </button>
      )}
      {canEdit && giving && (
        <GiveMoneyForm assignments={assignments} onDone={() => setGiving(false)} />
      )}

      <div className="space-y-2">
        <h3 className="font-semibold">Monthly balance</h3>
        {money.length === 0 && (
          <p className="text-sm text-muted-foreground">No money records yet.</p>
        )}
        {money.map((m) => (
          <div
            key={`${m.month}-${m.driver_id}-${m.vehicle_id}`}
            className="space-y-1 rounded-xl border border-border p-4 text-sm"
          >
            <p className="font-semibold">
              {monthLabel(m.month ?? "")} · {names.get(m.driver_id ?? "") ?? "Driver"}
            </p>
            <p>
              Brought forward {rupees(m.opening_balance_inr)} + given {rupees(m.given_inr)} − spent
              on fuel {rupees(m.spent_inr)}
            </p>
            <p className="font-medium">{balanceText(Number(m.closing_balance_inr ?? 0))}</p>
          </div>
        ))}
        <p className="text-xs text-muted-foreground">
          "Spent" counts only fills marked "Paid from my cash". Fills the owner paid directly are
          left out.
        </p>
      </div>

      <div className="space-y-2">
        <h3 className="font-semibold">Recent money given</h3>
        {advances.map((a) => (
          <div
            key={a.id}
            className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
          >
            <div>
              <p className="font-medium">
                {rupees(a.amount_inr)} · {names.get(a.driver_id) ?? "Driver"}
              </p>
              <p className="text-muted-foreground">
                {formatLogDate(a.given_on)} · {a.mode.toUpperCase()}
                {a.notes ? ` · ${a.notes}` : ""}
              </p>
            </div>
            <span className="text-xs">
              {a.acknowledged_at ? "✅ Received" : "⏳ Not confirmed"}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function GiveMoneyForm({
  assignments,
  onDone,
}: {
  assignments: { vehicle_id: string; driver_id: string; label: string }[];
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const [pick, setPick] = useState(0);
  const [amount, setAmount] = useState("");
  const [givenOn, setGivenOn] = useState(istDate());
  const [mode, setMode] = useState<Mode>("cash");
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const who = assignments[pick];
    if (!who) return setError("Assign a driver to a vehicle first.");
    if (!(Number(amount) > 0)) return setError("Enter the amount given.");
    setSaving(true);
    setError(null);
    const { error: insertError } = await supabase.from("fuel_advances").insert({
      vehicle_id: who.vehicle_id,
      driver_id: who.driver_id,
      given_on: givenOn,
      amount_inr: Number(amount),
      mode,
      notes: notes.trim() ? notes.trim().slice(0, 300) : null,
    });
    setSaving(false);
    if (insertError) return setError(insertError.message);
    await queryClient.invalidateQueries({ queryKey: ["admin-money"] });
    onDone();
  }

  const field = "h-12 w-full rounded-lg border border-input bg-background px-3 text-base";
  return (
    <form onSubmit={handleSubmit} className="space-y-3 rounded-xl border border-border p-4">
      <h3 className="font-semibold">Money given to driver</h3>
      <select value={pick} onChange={(e) => setPick(Number(e.target.value))} className={field}>
        {assignments.map((a, i) => (
          <option key={`${a.driver_id}-${a.vehicle_id}`} value={i}>
            {a.label}
          </option>
        ))}
      </select>
      <div className="grid grid-cols-2 gap-2">
        <input
          inputMode="decimal"
          placeholder="Amount ₹"
          value={amount}
          onChange={(e) => setAmount(cleanDecimal(e.target.value))}
          className={field}
        />
        <input
          type="date"
          value={givenOn}
          max={istDate()}
          onChange={(e) => setGivenOn(e.target.value)}
          className={field}
        />
      </div>
      <select value={mode} onChange={(e) => setMode(e.target.value as Mode)} className={field}>
        <option value="cash">Cash</option>
        <option value="upi">UPI</option>
        <option value="bank">Bank transfer</option>
        <option value="other">Other</option>
      </select>
      <input
        placeholder="Note (optional)"
        maxLength={300}
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        className={field}
      />
      {error && <p className="text-sm text-destructive">{error}</p>}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={onDone}
          className="h-12 rounded-lg border border-input text-sm"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="col-span-2 h-12 rounded-lg bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          {saving ? "…" : "Save"}
        </button>
      </div>
    </form>
  );
}
