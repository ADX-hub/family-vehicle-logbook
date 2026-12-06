// Pure checks for the End Day form, kept separate so they can be tested.

export type EndDayInput = { startKm: number; km: string; hasPhoto: boolean; places: string[] };

export function cleanPlaces(places: string[]): string[] {
  return places.map((p) => p.trim().replace(/\s+/g, " ")).filter((p) => p.length > 0);
}

/** Returns an error message, or null when the form can be sent. */
export function validateEndDay({ startKm, km, hasPhoto, places }: EndDayInput): string | null {
  const trimmed = km.trim();
  if (!/^\d{1,7}$/.test(trimmed)) {
    return "Enter the odometer km as a whole number. / মিটারের কিমি পুরো সংখ্যায় লিখুন।";
  }
  if (Number(trimmed) < startKm) {
    return `End km cannot be less than start km (${startKm}). / শেষের কিমি শুরুর কিমির (${startKm}) চেয়ে কম হতে পারে না।`;
  }
  if (!hasPhoto) {
    return "Take the odometer photo first. / আগে মিটারের ছবি তুলুন।";
  }
  const clean = cleanPlaces(places);
  if (clean.length === 0) {
    return "Add at least one place visited. / অন্তত একটি জায়গার নাম লিখুন।";
  }
  if (clean.length > 30) {
    return "At most 30 places. / সর্বোচ্চ ৩০টি জায়গা।";
  }
  if (clean.some((p) => p.length > 80)) {
    return "A place name is too long (80 letters max). / জায়গার নাম খুব লম্বা।";
  }
  return null;
}
