// Dates for the logbook are always India dates, whatever the phone's own clock zone is.
const IST_FORMAT = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Asia/Kolkata",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** India date as "YYYY-MM-DD" for the given moment (default: now). */
export function istDate(at: Date = new Date()): string {
  return IST_FORMAT.format(at);
}

/** India date of yesterday as "YYYY-MM-DD". */
export function istYesterday(at: Date = new Date()): string {
  return istDate(new Date(at.getTime() - 24 * 60 * 60 * 1000));
}

/** "YYYY-MM" folder name used for photo storage. */
export function istMonth(at: Date = new Date()): string {
  return istDate(at).slice(0, 7);
}

/** "6 Dec 2026" style label for a "YYYY-MM-DD" date. */
export function formatLogDate(isoDate: string): string {
  const [y = 1970, m = 1, d = 1] = isoDate.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
