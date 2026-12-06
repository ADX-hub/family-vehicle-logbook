// Small formatting helpers shared by the money and summary screens.

export const rupees = (n: number | null | undefined) =>
  `₹${Number(n ?? 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;

/** "2026-12-01" -> "December 2026" */
export function monthLabel(month: string): string {
  const [y = 1970, m = 1] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString("en-IN", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  });
}

/** Positive: the driver still holds owner's money. Negative: owner owes the driver. */
export function balanceText(balance: number): string {
  if (Math.abs(balance) < 0.005) return "Settled";
  return balance > 0 ? `Driver holds ${rupees(balance)}` : `Owner owes driver ${rupees(-balance)}`;
}
