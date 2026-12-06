// Correction requests: what a driver may propose, and how an admin applies it.

export type TargetTable = "daily_logs" | "fuel_records";

/** Fields a correction may change, per table. Anything else in a request is ignored. */
export const CORRECTABLE: Record<TargetTable, readonly string[]> = {
  daily_logs: ["start_km", "end_km"],
  fuel_records: ["litres", "amount_inr", "odometer_km"],
};

export const FIELD_LABEL: Record<string, string> = {
  start_km: "Start km",
  end_km: "End km",
  litres: "Litres",
  amount_inr: "Amount ₹",
  odometer_km: "Odometer km",
};

/** Turns the driver's typed values into a clean proposed_changes object (empty boxes skipped). */
export function buildProposed(
  table: TargetTable,
  typed: Record<string, string>,
): Record<string, number> {
  const out: Record<string, number> = {};
  for (const key of CORRECTABLE[table]) {
    const raw = (typed[key] ?? "").trim();
    if (raw === "") continue;
    const n = Number(raw);
    if (Number.isFinite(n) && n >= 0) out[key] = n;
  }
  return out;
}

export function validateRequest(reason: string): string | null {
  const r = reason.trim();
  if (r.length < 5) return "Write the reason (at least 5 letters). / কারণ লিখুন (অন্তত ৫ অক্ষর)।";
  if (r.length > 500) return "Reason is too long. / কারণ খুব লম্বা।";
  return null;
}

/**
 * The update an admin sends when approving: only allowed fields, price re-worked out
 * for fuel when litres or amount change.
 */
export function changesToApply(
  table: TargetTable,
  proposed: unknown,
  current: { litres?: number | null | undefined; amount_inr?: number | null | undefined },
): Record<string, number> {
  const out: Record<string, number> = {};
  if (proposed && typeof proposed === "object") {
    for (const key of CORRECTABLE[table]) {
      const v = (proposed as Record<string, unknown>)[key];
      if (typeof v === "number" && Number.isFinite(v) && v >= 0) out[key] = v;
    }
  }
  if (table === "fuel_records" && ("litres" in out || "amount_inr" in out)) {
    const litres = out["litres"] ?? Number(current.litres);
    const amount = out["amount_inr"] ?? Number(current.amount_inr);
    if (litres > 0) out["price_per_litre"] = Math.round((amount / litres) * 100) / 100;
  }
  return out;
}
