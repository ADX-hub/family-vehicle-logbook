import { describe, expect, it } from "vitest";

import { istDate, istMonth, istYesterday } from "../lib/ist-date";
import { buildPhotoPath } from "../lib/photo";
import { cleanPlaces, validateEndDay } from "../lib/end-day";
import { explainSaveError, validateStartDay } from "../lib/start-day";

describe("India dates", () => {
  it("uses the India date, not UTC, after 6:30 PM UTC", () => {
    const lateUtc = new Date("2026-12-05T19:00:00Z"); // 00:30 on 6 Dec in India
    expect(istDate(lateUtc)).toBe("2026-12-06");
    expect(istYesterday(lateUtc)).toBe("2026-12-05");
    expect(istMonth(lateUtc)).toBe("2026-12");
  });
});

describe("photo path", () => {
  it("starts with the uploader's id, as the storage policy requires", () => {
    const path = buildPhotoPath("user-1", new Date("2026-12-31T20:00:00Z"));
    expect(path).toMatch(/^user-1\/2027-01\/[0-9a-f-]{36}\.jpg$/);
  });
});

describe("start day form checks", () => {
  it("needs a whole-number km", () => {
    expect(validateStartDay({ km: "", hasPhoto: true })).toMatch(/whole number/);
    expect(validateStartDay({ km: "12.5", hasPhoto: true })).toMatch(/whole number/);
  });
  it("needs a photo", () => {
    expect(validateStartDay({ km: "25000", hasPhoto: false })).toMatch(/photo/);
  });
  it("accepts a valid entry", () => {
    expect(validateStartDay({ km: "25000", hasPhoto: true })).toBeNull();
  });
  it("explains a duplicate day and keeps database messages", () => {
    expect(explainSaveError({ code: "23505", message: "dup" }).message).toMatch(/already started/);
    expect(
      explainSaveError({ code: "P0001", message: "Drivers can only log today or yesterday." })
        .message,
    ).toBe("Drivers can only log today or yesterday.");
  });
});

describe("end day form checks", () => {
  const base = {
    startKm: 19591,
    km: "19650",
    hasPhoto: true,
    places: ["Office", " Agartala ", ""],
  };
  it("accepts a valid entry and tidies places", () => {
    expect(validateEndDay(base)).toBeNull();
    expect(cleanPlaces(base.places)).toEqual(["Office", "Agartala"]);
  });
  it("rejects end km below start km", () => {
    expect(validateEndDay({ ...base, km: "19500" })).toMatch(/less than start/);
  });
  it("needs a photo and a place", () => {
    expect(validateEndDay({ ...base, hasPhoto: false })).toMatch(/photo/);
    expect(validateEndDay({ ...base, places: ["  ", ""] })).toMatch(/at least one place/);
  });
});
