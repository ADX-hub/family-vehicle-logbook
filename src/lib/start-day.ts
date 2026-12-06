// Pure checks for the Start Day form, kept separate so they can be tested.

export type StartDayInput = { km: string; hasPhoto: boolean };

/** Returns an error message, or null when the form can be sent. */
export function validateStartDay({ km, hasPhoto }: StartDayInput): string | null {
  const trimmed = km.trim();
  if (!/^\d{1,7}$/.test(trimmed)) {
    return "Enter the odometer km as a whole number. / মিটারের কিমি পুরো সংখ্যায় লিখুন।";
  }
  if (!hasPhoto) {
    return "Take the odometer photo first. / আগে মিটারের ছবি তুলুন।";
  }
  return null;
}

/** Turns a database or network error into a message the driver can act on. */
export function explainSaveError(err: unknown): { message: string; offline: boolean } {
  const e = err as { code?: string; message?: string; name?: string } | null;
  const text = e?.message ?? "";
  if (
    (typeof navigator !== "undefined" && !navigator.onLine) ||
    e?.name === "TypeError" ||
    /failed to fetch|network/i.test(text)
  ) {
    return {
      message:
        "No internet. Your km is saved on this phone, send again later. / ইন্টারনেট নেই। কিমি ফোনে রাখা আছে, পরে আবার পাঠান।",
      offline: true,
    };
  }
  if (e?.code === "23505") {
    return {
      message: "This day is already started. / এই দিন আগেই শুরু হয়েছে।",
      offline: false,
    };
  }
  // Messages raised by the database rules are already written for people.
  return { message: text || "Could not save. Please try again.", offline: false };
}

/** DTE is optional: blank is fine, otherwise a whole number up to 2000 km. */
export function validateDte(dte: string): string | null {
  const t = dte.trim();
  if (t === "") return null;
  if (!/^\d{1,4}$/.test(t) || Number(t) > 2000) {
    return "DTE should be a whole number of km (0-2000), or blank. / DTE পুরো সংখ্যায় (০-২০০০) লিখুন, বা খালি রাখুন।";
  }
  return null;
}

export const dteValue = (dte: string): number | null => (dte.trim() === "" ? null : Number(dte));
