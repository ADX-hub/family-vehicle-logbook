// Driver screen wording: English with Bengali beside it (approved list in the project notes).
export const L = {
  today: "Today / আজ",
  yesterday: "Yesterday / গতকাল",
  startDay: "Start Day / দিন শুরু",
  endDay: "End Day / দিন শেষ",
  odometer: "Odometer reading (km) / মিটার রিডিং (কিমি)",
  takePhoto: "Take odometer photo / মিটারের ছবি তুলুন",
  retakePhoto: "Retake photo / আবার ছবি তুলুন",
  submit: "Submit / জমা দিন",
  saved: "Saved / সেভ হয়েছে",
  waitingCheck: "Waiting for check / যাচাইয়ের অপেক্ষায়",
  verified: "Verified / যাচাই হয়েছে",
  needsCorrection: "Needs correction / সংশোধন দরকার",
  noInternet:
    "No internet. Saved on this phone, send again later. / ইন্টারনেট নেই। ফোনে রাখা আছে, পরে আবার পাঠান।",
  noVehicle:
    "No vehicle is assigned to you. Please tell the owner. / আপনাকে কোনো গাড়ি দেওয়া হয়নি। মালিককে জানান।",
  dayStarted: "Day started / দিন শুরু হয়েছে",
  startKm: "Start km / শুরুর কিমি",
  lastReading: "Last reading / শেষ রিডিং",
  endKm: "End km / শেষের কিমি",
  placesVisited: "Places visited / কোথায় কোথায় গেলেন",
  addPlace: "Add place / জায়গা যোগ করুন",
  remarks: "Remarks / মন্তব্য",
  distanceToday: "Distance today / আজকের দূরত্ব",
  cancel: "Cancel / বাতিল",
  remove: "Remove / মুছুন",
} as const;

export type RecordStatus = "in_progress" | "submitted" | "verified" | "needs_correction";

export function statusLabel(status: RecordStatus): string {
  switch (status) {
    case "in_progress":
      return L.dayStarted;
    case "submitted":
      return L.waitingCheck;
    case "verified":
      return L.verified;
    case "needs_correction":
      return L.needsCorrection;
  }
}
