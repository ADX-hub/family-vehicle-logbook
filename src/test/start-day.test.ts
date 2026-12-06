import { describe, expect, it } from "vitest";

import { istDate, istMonth, istYesterday } from "../lib/ist-date";
import { buildPhotoPath } from "../lib/photo";
import { cleanPlaces, validateEndDay } from "../lib/end-day";
import { cleanDecimal, filledAtFor, pricePerLitre, validateFuel } from "../lib/fuel";
import { dteValue, explainSaveError, validateDte, validateStartDay } from "../lib/start-day";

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

describe("fuel form", () => {
  const ok = {
    litres: "35.5",
    amount: "3290",
    odometer: "19650",
    hasPhoto: true,
    tankCapacity: 50,
  };
  it("works out price per litre", () => {
    expect(pricePerLitre("35.5", "3290")).toBe(92.68);
    expect(pricePerLitre("", "3290")).toBeNull();
  });
  it("price x litres stays within the database's 2% bill check", () => {
    const p = pricePerLitre("35.5", "3290")!;
    expect(Math.abs(35.5 * p - 3290)).toBeLessThanOrEqual(Math.max(5, 3290 * 0.02));
  });
  it("cleans typed numbers", () => {
    expect(cleanDecimal("3,290.555")).toBe("3290.55");
    expect(cleanDecimal("1.2.3")).toBe("1.23");
  });
  it("accepts a valid fill and rejects mistakes", () => {
    expect(validateFuel(ok)).toBeNull();
    expect(validateFuel({ ...ok, litres: "80" })).toMatch(/tank holds/);
    expect(validateFuel({ ...ok, amount: "329" })).toMatch(/Price per litre/);
    expect(validateFuel({ ...ok, hasPhoto: false })).toMatch(/receipt photo/);
  });
  it("stores yesterday's fill at midday India time", () => {
    expect(filledAtFor("yesterday", "2026-12-05")).toBe("2026-12-05T06:30:00.000Z");
  });
});

describe("DTE reading", () => {
  it("is optional but must be a sensible number", () => {
    expect(validateDte("")).toBeNull();
    expect(validateDte("200")).toBeNull();
    expect(validateDte("2500")).toMatch(/DTE/);
    expect(dteValue("")).toBeNull();
    expect(dteValue("350")).toBe(350);
  });
});
