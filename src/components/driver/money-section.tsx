import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import { L } from "../../lib/driver-labels";
import { formatLogDate } from "../../lib/ist-date";
import { rupees } from "../../lib/money";

/** Money the owner gave this driver, with a tap to confirm receipt, and the running balance. */
export function MoneySection({ vehicleId }: { vehicleId: string }) {
  const queryClient = useQueryClient();
  const data = useQuery({
    queryKey: ["driver-money", vehicleId],
    queryFn: async () => {
      const [advances, balance] = await Promise.all([
        supabase
          .from("fuel_advances")
          .select("id, given_on, amount_inr, mode, acknowledged_at")
          .eq("vehicle_id", vehicleId)
          .order("given_on", { ascending: false })
          .limit(5),
        supabase
          .from("v_fuel_money")
          .select("closing_balance_inr")
          .eq("vehicle_id", vehicleId)
          .order("month", { ascending: false })
          .limit(1)
          .maybeSingle(),
      ]);
      if (advances.error) throw advances.error;
      if (balance.error) throw balance.error;
      return { advances: advances.data ?? [], balance: balance.data?.closing_balance_inr ?? null };
    },
  });
  const ack = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("fuel_advances")
        .update({ acknowledged_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["driver-money", vehicleId] }),
  });

  if (!data.data || (data.data.advances.length === 0 && data.data.balance === null)) return null;
  const { advances, balance } = data.data;

  return (
    <div className="space-y-2">
      <h2 className="text-sm font-medium text-muted-foreground">{L.moneyReceived}</h2>
      {balance !== null && (
        <p className="rounded-lg bg-muted/60 px-3 py-2 text-foreground">
          {L.balanceWithMe}: <span className="font-semibold">{rupees(balance)}</span>
        </p>
      )}
      {advances.map((a) => (
        <div
          key={a.id}
          className="flex items-center justify-between gap-2 rounded-lg border border-border px-3 py-2 text-sm"
        >
          <div>
            <p className="font-medium">{rupees(a.amount_inr)}</p>
            <p className="text-muted-foreground">
              {formatLogDate(a.given_on)} · {a.mode.toUpperCase()}
            </p>
          </div>
          {a.acknowledged_at ? (
            <span className="text-xs">✅</span>
          ) : (
            <button
              type="button"
              disabled={ack.isPending}
              onClick={() => ack.mutate(a.id)}
              className="rounded-lg bg-primary px-3 py-2 text-xs font-semibold text-primary-foreground disabled:opacity-50"
            >
              {L.iReceived}
            </button>
          )}
        </div>
      ))}
      {ack.error && <p className="text-sm text-destructive">{ack.error.message}</p>}
    </div>
  );
}
