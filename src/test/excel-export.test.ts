import ExcelJS from "exceljs";
import { describe, expect, it } from "vitest";

import { fillWorkbook, type ExportData } from "../lib/excel-export";

const data: ExportData = {
  monthLabel: "December 2026",
  logs: [
    {
      log_date: "2026-12-07",
      vehicle_name: "Bolero Neo",
      driver_name: "Driver",
      start_km: 19632,
      end_km: 19700,
      distance_km: 68,
      places: "Office → Agartala",
      remarks: null,
      status: "submitted",
    },
    {
      log_date: "2026-12-06",
      vehicle_name: "Bolero Neo",
      driver_name: "Driver",
      start_km: 19591,
      end_km: 19632,
      distance_km: 41,
      places: "Office",
      remarks: null,
      status: "verified",
    },
  ],
  fuel: [
    {
      filled_at: "2026-12-06T19:00:00Z", // 7 Dec in India
      vehicle_name: "Bolero Neo",
      driver_name: "Driver",
      odometer_km: 19617,
      litres: 10.6,
      amount_inr: 1000,
      price_per_litre: 94.34,
      is_full_tank: false,
      payment_source: "owner_direct",
      pump_name: null,
      status: "verified",
    },
  ],
  summary: [
    {
      vehicle_name: "Bolero Neo",
      total_km: 109,
      operating_days: 2,
      avg_daily_km: 54.5,
      opening_km: 19591,
      closing_km: 19700,
      litres: 10.6,
      fuel_spend_inr: 1000,
      avg_price_per_litre: 94.34,
      km_per_litre: null,
      mileage_method: "Not enough data",
      rupees_per_km: null,
    },
  ],
  money: [
    {
      driver_name: "Driver",
      vehicle_name: "Bolero Neo",
      opening_balance_inr: 0,
      given_inr: 2000,
      spent_inr: 0,
      closing_balance_inr: 2000,
    },
  ],
};

describe("Excel export", () => {
  it("writes four sheets, sorted by date, with totals", async () => {
    const wb = fillWorkbook(new ExcelJS.Workbook(), data);
    const buffer = await wb.xlsx.writeBuffer();
    const back = new ExcelJS.Workbook();
    await back.xlsx.load(buffer as ArrayBuffer);

    expect(back.worksheets.map((w) => w.name)).toEqual([
      "Daily KM",
      "Fuel",
      "Monthly summary",
      "Driver money",
    ]);
    const km = back.getWorksheet("Daily KM")!;
    expect(km.getRow(2).getCell(3).value).toBe(19591); // 6 Dec first
    expect(km.getRow(4).getCell(2).value).toBe("TOTAL");
    expect((km.getRow(4).getCell(5).value as { formula: string }).formula).toBe("SUM(E2:E3)");
    const fuel = back.getWorksheet("Fuel")!;
    expect((fuel.getRow(2).getCell(1).value as Date).toISOString().slice(0, 10)).toBe("2026-12-07");
    expect(fuel.getRow(2).getCell(8).value).toBe("Owner");
    expect(back.getWorksheet("Driver money")!.getRow(2).getCell(6).value).toBe(2000);
  });
});
