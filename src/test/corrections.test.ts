import { describe, expect, it } from "vitest";

import { buildProposed, changesToApply, validateRequest } from "../lib/corrections";

describe("correction requests", () => {
  it("keeps only allowed, filled-in numbers", () => {
    expect(
      buildProposed("daily_logs", { end_km: "19630", start_km: "", status: "verified" }),
    ).toEqual({
      end_km: 19630,
    });
  });
  it("needs a reason", () => {
    expect(validateRequest("ok")).toMatch(/reason/);
    expect(validateRequest("Typed 19622, meter showed 19632")).toBeNull();
  });
  it("ignores fields outside the allowed list when applying", () => {
    expect(
      changesToApply("daily_logs", { end_km: 19632, driver_id: "x", status: "verified" }, {}),
    ).toEqual({
      end_km: 19632,
    });
  });
  it("re-works out the fuel price when litres change", () => {
    expect(
      changesToApply("fuel_records", { litres: 10 }, { litres: 10.6, amount_inr: 1000 }),
    ).toEqual({
      litres: 10,
      price_per_litre: 100,
    });
  });
});
