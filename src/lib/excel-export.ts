// Builds the monthly Excel workbook. ExcelJS is loaded only when someone taps Download,
// so it does not slow down the app for drivers.
import type { Workbook, Worksheet } from "exceljs";

export type ExportLog = {
  log_date: string;
  vehicle_name: string;
  driver_name: string;
  start_km: number;
  end_km: number | null;
  distance_km: number | null;
  places: string | null;
  remarks: string | null;
  status: string;
};
export type ExportFuel = {
  filled_at: string;
  vehicle_name: string;
  driver_name: string;
  odometer_km: number;
  litres: number;
  amount_inr: number;
  price_per_litre: number;
  is_full_tank: boolean;
  payment_source: string;
  pump_name: string | null;
  status: string;
};
export type ExportSummary = {
  vehicle_name: string;
  total_km: number;
  operating_days: number;
  avg_daily_km: number | null;
  opening_km: number | null;
  closing_km: number | null;
  litres: number;
  fuel_spend_inr: number;
  avg_price_per_litre: number | null;
  km_per_litre: number | null;
  mileage_method: string;
  rupees_per_km: number | null;
};
export type ExportMoney = {
  driver_name: string;
  vehicle_name: string;
  opening_balance_inr: number;
  given_inr: number;
  spent_inr: number;
  closing_balance_inr: number;
};
export type ExportData = {
  monthLabel: string;
  logs: ExportLog[];
  fuel: ExportFuel[];
  summary: ExportSummary[];
  money: ExportMoney[];
};

const STATUS: Record<string, string> = {
  in_progress: "Day not ended",
  submitted: "Waiting for check",
  verified: "Verified",
  needs_correction: "Needs correction",
};

function istDateOf(iso: string): Date {
  // Excel dates have no time zone; store the India calendar date at midnight UTC.
  const d = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date(iso));
  return new Date(`${d}T00:00:00Z`);
}

function styleHeader(ws: Worksheet) {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FF0F172A" } };
  row.alignment = { vertical: "middle" };
  ws.views = [{ state: "frozen", ySplit: 1 }];
}

export function fillWorkbook(wb: Workbook, data: ExportData): Workbook {
  wb.creator = "Vehicle Logbook";
  wb.created = new Date();

  // Sheet 1: daily km (what the client's per-km bill is worked out from)
  const km = wb.addWorksheet("Daily KM");
  km.columns = [
    { header: "Date", key: "date", width: 12, style: { numFmt: "dd-mmm-yyyy" } },
    { header: "Vehicle", key: "vehicle", width: 14 },
    { header: "Start km", key: "start", width: 10 },
    { header: "End km", key: "end", width: 10 },
    { header: "Distance km", key: "distance", width: 12 },
    { header: "Places visited", key: "places", width: 40 },
    { header: "Driver", key: "driver", width: 16 },
    { header: "Status", key: "status", width: 18 },
    { header: "Remarks", key: "remarks", width: 30 },
  ];
  for (const l of [...data.logs].sort((a, b) => a.log_date.localeCompare(b.log_date))) {
    km.addRow({
      date: new Date(`${l.log_date}T00:00:00Z`),
      vehicle: l.vehicle_name,
      start: l.start_km,
      end: l.end_km,
      distance: l.distance_km,
      places: l.places,
      driver: l.driver_name,
      status: STATUS[l.status] ?? l.status,
      remarks: l.remarks,
    });
  }
  if (data.logs.length) {
    const last = km.rowCount;
    const total = km.addRow({
      date: null,
      vehicle: "TOTAL",
      distance: { formula: `SUM(E2:E${last})` },
    });
    total.font = { bold: true };
  }
  styleHeader(km);

  // Sheet 2: fuel fills
  const fuel = wb.addWorksheet("Fuel");
  fuel.columns = [
    { header: "Date", key: "date", width: 12, style: { numFmt: "dd-mmm-yyyy" } },
    { header: "Vehicle", key: "vehicle", width: 14 },
    { header: "Odometer km", key: "odo", width: 12 },
    { header: "Litres", key: "litres", width: 9, style: { numFmt: "0.00" } },
    { header: "Amount ₹", key: "amount", width: 11, style: { numFmt: "#,##0.00" } },
    { header: "₹ per litre", key: "price", width: 11, style: { numFmt: "0.00" } },
    { header: "Full tank", key: "full", width: 10 },
    { header: "Paid by", key: "paid", width: 14 },
    { header: "Pump", key: "pump", width: 18 },
    { header: "Driver", key: "driver", width: 16 },
    { header: "Status", key: "status", width: 18 },
  ];
  for (const f of [...data.fuel].sort((a, b) => a.filled_at.localeCompare(b.filled_at))) {
    fuel.addRow({
      date: istDateOf(f.filled_at),
      vehicle: f.vehicle_name,
      odo: f.odometer_km,
      litres: Number(f.litres),
      amount: Number(f.amount_inr),
      price: Number(f.price_per_litre),
      full: f.is_full_tank ? "Yes" : "No",
      paid: f.payment_source === "driver_cash" ? "Driver's cash" : "Owner",
      pump: f.pump_name,
      driver: f.driver_name,
      status: STATUS[f.status] ?? f.status,
    });
  }
  if (data.fuel.length) {
    const last = fuel.rowCount;
    const total = fuel.addRow({
      vehicle: "TOTAL",
      litres: { formula: `SUM(D2:D${last})` },
      amount: { formula: `SUM(E2:E${last})` },
    });
    total.font = { bold: true };
  }
  styleHeader(fuel);

  // Sheet 3: monthly summary per vehicle
  const sum = wb.addWorksheet("Monthly summary");
  sum.columns = [
    { header: `Month: ${data.monthLabel}`, key: "label", width: 26 },
    ...data.summary.map((s, i) => ({ header: s.vehicle_name, key: `v${i}`, width: 18 })),
  ];
  const rows: [string, (s: ExportSummary) => string | number | null][] = [
    ["Total distance (km)", (s) => s.total_km],
    ["Days driven", (s) => s.operating_days],
    ["Average km per day", (s) => s.avg_daily_km],
    ["Opening odometer", (s) => s.opening_km],
    ["Closing odometer", (s) => s.closing_km],
    ["Fuel (litres)", (s) => Number(s.litres)],
    ["Fuel cost (₹)", (s) => Number(s.fuel_spend_inr)],
    ["Average ₹ per litre", (s) => s.avg_price_per_litre],
    ["Mileage (km per litre)", (s) => s.km_per_litre],
    ["Mileage worked out from", (s) => s.mileage_method],
    ["Fuel cost per km (₹)", (s) => s.rupees_per_km],
  ];
  for (const [label, get] of rows) {
    const r: Record<string, string | number | null> = { label };
    data.summary.forEach((s, i) => (r[`v${i}`] = get(s)));
    sum.addRow(r);
  }
  styleHeader(sum);

  // Sheet 4: money given to the driver vs spent from his cash
  const money = wb.addWorksheet("Driver money");
  money.columns = [
    { header: "Driver", key: "driver", width: 16 },
    { header: "Vehicle", key: "vehicle", width: 14 },
    { header: "Brought forward ₹", key: "open", width: 16, style: { numFmt: "#,##0.00" } },
    { header: "Given ₹", key: "given", width: 12, style: { numFmt: "#,##0.00" } },
    { header: "Spent on fuel ₹", key: "spent", width: 15, style: { numFmt: "#,##0.00" } },
    { header: "Balance with driver ₹", key: "close", width: 20, style: { numFmt: "#,##0.00" } },
  ];
  for (const m of data.money) {
    money.addRow({
      driver: m.driver_name,
      vehicle: m.vehicle_name,
      open: Number(m.opening_balance_inr),
      given: Number(m.given_inr),
      spent: Number(m.spent_inr),
      close: Number(m.closing_balance_inr),
    });
  }
  styleHeader(money);

  return wb;
}

/** Loads ExcelJS, builds the workbook and starts the download in the browser. */
export async function downloadMonthExcel(data: ExportData, fileName: string): Promise<void> {
  const ExcelJS = (await import("exceljs")).default;
  const wb = fillWorkbook(new ExcelJS.Workbook(), data);
  const buffer = await wb.xlsx.writeBuffer();
  const blob = new Blob([buffer], {
    type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = fileName;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}
