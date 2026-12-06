// Pure helpers for the fuel form, kept separate so they can be tested.

export type FuelInput = {
  litres: string;
  amount: string;
  odometer: string;
  hasPhoto: boolean;
  tankCapacity: number | null;
};

const DECIMAL = /^\d{1,6}(\.\d{1,2})?$/;

/** Price per litre from the bill, rounded to paise. Null until both numbers are valid. */
export function pricePerLitre(litres: string, amount: string): number | null {
  if (!DECIMAL.test(litres.trim()) || !DECIMAL.test(amount.trim())) return null;
  const l = Number(litres);
  const a = Number(amount);
  if (l <= 0 || a <= 0) return null;
  return Math.round((a / l) * 100) / 100;
}

/** Keeps only digits and one dot with at most 2 decimals. */
export function cleanDecimal(value: string): string {
  const [whole = "", ...rest] = value.replace(/[^\d.]/g, "").split(".");
  return rest.length ? `${whole.slice(0, 6)}.${rest.join("").slice(0, 2)}` : whole.slice(0, 6);
}

export function validateFuel({
  litres,
  amount,
  odometer,
  hasPhoto,
  tankCapacity,
}: FuelInput): string | null {
  if (!DECIMAL.test(litres.trim()) || Number(litres) <= 0 || Number(litres) > 200) {
    return "Enter litres from the receipt, e.g. 35.5 / রসিদ থেকে লিটার লিখুন, যেমন 35.5";
  }
  if (tankCapacity && Number(litres) > tankCapacity + 5) {
    return `More litres than the tank holds (${tankCapacity} L). Please check. / ট্যাঙ্কে এত লিটার ধরে না (${tankCapacity} L)। দেখে নিন।`;
  }
  if (!DECIMAL.test(amount.trim()) || Number(amount) <= 0) {
    return "Enter the amount from the receipt. / রসিদ থেকে টাকার পরিমাণ লিখুন।";
  }
  const price = pricePerLitre(litres, amount);
  if (price === null || price < 30 || price > 200) {
    return "Price per litre looks wrong. Check litres and amount. / প্রতি লিটারের দাম ভুল লাগছে। লিটার ও টাকা দেখে নিন।";
  }
  if (!/^\d{1,7}$/.test(odometer.trim())) {
    return "Enter the odometer km as a whole number. / মিটারের কিমি পুরো সংখ্যায় লিখুন।";
  }
  if (!hasPhoto) {
    return "Take the receipt photo first. / আগে রসিদের ছবি তুলুন।";
  }
  return null;
}

/** Time to store for the fill: now for today, midday India time for yesterday. */
export function filledAtFor(
  day: "today" | "yesterday",
  yesterdayIso: string,
  now: Date = new Date(),
): string {
  return day === "today"
    ? now.toISOString()
    : new Date(`${yesterdayIso}T12:00:00+05:30`).toISOString();
}
