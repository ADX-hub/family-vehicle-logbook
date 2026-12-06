import { describe, expect, it } from "vitest";

import { balanceText, monthLabel, rupees } from "../lib/money";

describe("money helpers", () => {
  it("formats rupees and months", () => {
    expect(rupees(3290.5)).toBe("₹3,290.5");
    expect(monthLabel("2026-12-01")).toBe("December 2026");
  });
  it("explains who holds the balance", () => {
    expect(balanceText(500)).toBe("Driver holds ₹500");
    expect(balanceText(-200)).toBe("Owner owes driver ₹200");
    expect(balanceText(0)).toBe("Settled");
  });
});
