# Family Vehicle Logbook

A phone-first web app (installable on Android as a PWA) that replaces a paper logbook for one family car and its hired driver.

- **The driver** records each working day: odometer reading and photo at the start, odometer, photo and places visited at the end, plus every fuel fill with its receipt. Labels are in English and Bengali.
- **The family admins** check and verify each day, fix mistakes through correction requests, record cash given to the driver for fuel, and download a monthly Excel sheet (km, fuel, mileage, money).
- **A viewer** (a relative) can see everything but change nothing.

The app is built around one idea: **the database enforces the rules, not the screen.** Even if someone bypasses the app and calls the API directly, Postgres Row Level Security and triggers decide what each person can see and change.

## Tech stack

| Layer | What | Why |
| --- | --- | --- |
| Frontend | React 19, TypeScript, TanStack Start + TanStack Router (file-based routes), Tailwind CSS 4, shadcn/ui (Radix) | Typed, fast, mobile-first UI |
| Backend | Supabase: Postgres, Auth (email + password), Storage (private photo bucket) | No custom server to run; rules live in SQL |
| Rules engine | Postgres Row Level Security policies, `security definer` helper functions, `before insert/update` triggers | Rules cannot be bypassed from the browser |
| Reports | SQL views (`security_invoker`), ExcelJS loaded only when Export is tapped | Heavy maths in SQL, small app bundle |
| PWA | `public/manifest.webmanifest`, `public/sw.js` (online-first service worker) | Installs on Android, never shows stale pages |
| Tests | Vitest + Testing Library + jsdom | Pure validation logic is unit tested |
| Tooling | Lovable (initial UI scaffold, kept in sync with `main`), Claude Code (most features), GitHub | AI-assisted, reviewed diffs |

## Folder map

```
.
├── public/                      icons, manifest.webmanifest, sw.js (service worker)
├── src/
│   ├── routes/                  one file = one URL (TanStack file-based routing)
│   │   ├── __root.tsx           app shell: <html>, head tags, providers, <Outlet/>
│   │   ├── index.tsx            "/"  -> sends you to your home screen by role
│   │   ├── login.tsx            "/login"
│   │   ├── _authenticated.tsx   layout guard: no login or no active role -> /login
│   │   ├── _authenticated.driver.tsx     "/driver"    driver's day screen
│   │   └── _authenticated.dashboard.tsx  "/dashboard" admin/viewer tabs: Today, Monthly, Money, Setup
│   ├── components/
│   │   ├── driver/              Start Day, End Day, fuel, DTE input, photo picker, money, correction request
│   │   ├── admin/               review cards + verify, corrections list, monthly tab, money tab, setup tab, Excel export button
│   │   ├── ui/                  shadcn/ui building blocks (button, card, dialog...) - generated, rarely edited
│   │   └── vehicle-logbook-shell.tsx   top bar + page frame
│   ├── lib/                     pure logic, no React - this is what the tests cover
│   │   ├── auth-routing.ts      role -> home route (driver -> /driver, admin/viewer -> /dashboard)
│   │   ├── start-day.ts         Start Day + DTE validation, friendly save-error messages
│   │   ├── end-day.ts           End Day validation, clean list of places
│   │   ├── fuel.ts              fuel form validation, price per litre, fill time
│   │   ├── corrections.ts       which fields can be corrected, building/applying proposed changes
│   │   ├── money.ts             rupee formatting, month labels, balance text
│   │   ├── excel-export.ts      builds the 4-sheet monthly workbook
│   │   ├── photo.ts             compress photo, build storage path, upload, signed URL
│   │   ├── ist-date.ts          today/yesterday/month in India time
│   │   ├── driver-labels.ts     English + Bengali label pairs
│   │   └── register-sw.ts       registers the service worker
│   ├── integrations/supabase/
│   │   ├── client.ts            browser Supabase client (publishable key + logged-in user's token)
│   │   ├── client.server.ts     server-side client (generated)
│   │   ├── auth-middleware.ts   `requireSupabaseAuth` server-function middleware (generated)
│   │   └── types.ts             TypeScript types generated from the database schema
│   ├── test/                    Vitest tests
│   ├── start.ts                 request middleware: error page + CSRF protection
│   ├── server.ts                server entry, turns crashes into a clean error page
│   └── router.tsx               router setup
├── supabase/config.toml         Supabase project link
├── vite.config.ts, vitest.config.ts, tsconfig.json, eslint.config.js
└── .env                         Supabase URL + publishable key (public by design, see Security)
```

The database SQL (tables, rules, views) is applied in the Supabase SQL editor and is summarised below; it is not stored as migrations in this repo.

## How a request is protected (middleware and guards)

There are four layers, from the outside in:

1. **Request middleware, `src/start.ts`.** Every request passes through `errorMiddleware` (turns a crash into a friendly error page) and `csrfMiddleware` (blocks cross-site calls to server functions).
2. **Route guard, `src/routes/_authenticated.tsx`.** Before any protected page loads, `beforeLoad` checks there is a logged-in user, calls the database function `my_role()`, and redirects: no user or switched-off account goes to `/login`; a driver can only be on `/driver`; admins and viewers only on `/dashboard`. The mapping lives in `src/lib/auth-routing.ts` and is unit tested.
3. **Server-function auth middleware, `src/integrations/supabase/auth-middleware.ts`.** `requireSupabaseAuth` reads the `Authorization: Bearer <token>` header, rejects missing or malformed tokens, verifies the token with Supabase (`getClaims`), and passes a per-user Supabase client and `userId` to the server function. It is ready for future server functions; today all data calls go straight from the browser to Supabase, so the next layer does the real enforcement.
4. **The database, Row Level Security + triggers.** The final word on every read and write (details below). The screen guards are for convenience; this layer is for security.

## Database schema

```mermaid
erDiagram
    profiles ||--o{ vehicle_drivers : "assigned as driver"
    vehicles ||--o{ vehicle_drivers : "has drivers"
    vehicles ||--o{ daily_logs : "one per day"
    profiles ||--o{ daily_logs : "driver"
    daily_logs ||--o{ daily_log_locations : "places visited, in order"
    vehicles ||--o{ fuel_records : ""
    profiles ||--o{ fuel_records : "driver"
    vehicles ||--o{ fuel_advances : ""
    profiles ||--o{ fuel_advances : "money given to driver"
    profiles ||--o{ correction_requests : "requested_by"
    vehicles ||--o{ documents : "insurance, PUC, service"

    profiles {
        uuid id PK "same id as the login (auth.users)"
        text full_name
        text phone
        app_role role "admin | driver | viewer"
        bool is_active "admin switches on/off"
    }
    vehicles {
        uuid id PK
        text name "nickname, e.g. Bolero Neo"
        text model
        fuel_type fuel_type "diesel | petrol | cng | electric"
        numeric tank_capacity_l
        int daily_km_alert "flag days above this"
        bool is_active
    }
    vehicle_drivers {
        uuid vehicle_id PK,FK
        uuid driver_id PK,FK
        date assigned_on
    }
    daily_logs {
        uuid id PK
        uuid vehicle_id FK
        uuid driver_id FK
        date log_date "unique per vehicle"
        int start_km
        int end_km
        int distance_km "generated: end - start"
        int start_dte_km "distance-to-empty, optional"
        int end_dte_km
        text start_photo_path
        text end_photo_path
        record_status status "in_progress | submitted | verified | needs_correction"
        uuid verified_by FK
    }
    daily_log_locations {
        uuid id PK
        uuid daily_log_id FK
        smallint seq
        text place_name
    }
    fuel_records {
        uuid id PK
        uuid vehicle_id FK
        uuid driver_id FK
        timestamptz filled_at
        int odometer_km
        numeric litres
        numeric amount_inr
        numeric price_per_litre
        bool is_full_tank
        payment_source payment_source "driver_cash | owner_direct"
        text receipt_photo_path
        record_status status
    }
    fuel_advances {
        uuid id PK
        uuid vehicle_id FK
        uuid driver_id FK
        uuid given_by FK
        date given_on
        numeric amount_inr
        money_mode mode "cash | upi | bank | other"
        timestamptz acknowledged_at "driver taps Received"
    }
    correction_requests {
        uuid id PK
        text target_table "daily_logs | fuel_records"
        uuid target_id
        uuid requested_by FK
        text reason
        jsonb proposed_changes
        request_status status "pending | approved | rejected"
    }
    audit_logs {
        bigint id PK
        text table_name
        uuid record_id
        text action "INSERT | UPDATE | DELETE"
        uuid changed_by
        jsonb old_data
        jsonb new_data
    }
    documents {
        uuid id PK
        uuid vehicle_id FK
        text doc_type
        text storage_path
        date valid_until
    }
```

**Report views** (all `security_invoker = true`, so they obey the same RLS as the tables underneath):

| View | One row per | Used for |
| --- | --- | --- |
| `v_daily_logs` | day | daily log + vehicle and driver names, places joined with →, unusual-distance flag, km gap from the previous day |
| `v_fuel_mileage` | full-tank to full-tank interval | classic tank-to-tank km/litre |
| `v_dte_mileage` | vehicle per month | km/litre and ₹/km using the car's distance-to-empty reading (see below) |
| `v_monthly_summary` | vehicle per month | total km, operating days, opening/closing km, litres, fuel spend, average price, km/litre |
| `v_fuel_money` | vehicle + driver per month | cash given vs spent, opening and closing balance carried month to month |

**Private photo storage:** bucket `vehicle-files`, 5 MB per file, images or PDF. Files are saved as `<uploader user id>/<yyyy-mm>/<random>.jpg`. Photos are compressed on the phone before upload (`src/lib/photo.ts`) and shown with short-lived signed URLs.

## Roles and Row Level Security

| Role | Can see | Can change |
| --- | --- | --- |
| **admin** | everything, including the audit log | everything: verify, correct, add older days, people, roles, vehicles, money |
| **driver** | only their own logs, fuel, advances and photos, and their assigned vehicle | start and end today's or yesterday's day, add fuel, tick "received" on an advance, request a correction |
| **viewer** | everything except the audit log | nothing |
| switched-off account | nothing, not even their own past entries | nothing |

How it is built (in SQL):

- **Helper functions** `my_role()`, `is_admin()`, `can_view_all()`, `drives(vehicle_id)` read the caller's active role. They are `security definer` so they can read `profiles` without tripping RLS on themselves.
- **Per-table policies**, for example: drivers may insert a daily log only for a vehicle they drive and only as themselves; a driver may update a log only while it is `in_progress`; fuel records can be added by drivers but never edited or deleted by them.
- **One restrictive policy on every table**, `<table>_active_users_only`, requires an active role. Switching a person off instantly locks them out of all data and photos, while their history stays for the records.
- **Logged-out visitors** (`anon`) have every table and function revoked.
- **Storage policies**: upload only into your own folder; drivers see only their own photos; only admins delete; there is no update policy, so a photo can never be silently replaced.

## Business rules (validation in two places)

Every rule is checked twice: in `src/lib` so the driver gets an instant, friendly message in English and Bengali, and in a database trigger so the rule holds even if the app is bypassed.

| Rule | App (`src/lib`) | Database (trigger / constraint) |
| --- | --- | --- |
| Odometer is a whole number, photo required | `start-day.ts`, `end-day.ts`, `fuel.ts` | `not null` photo paths, `check (start_km >= 0)` |
| Odometer can never go backwards | | `daily_log_rules()` compares with the last reading |
| End km not below start km | `end-day.ts` | `daily_logs_end_not_below_start` constraint |
| One log per vehicle per day | friendly message for error `23505` | `unique (vehicle_id, log_date)` |
| Drivers log only today or yesterday (India time) | `ist-date.ts` | `daily_log_rules()`, `fuel_record_rules()` using `today_ist()` |
| At least one place visited to end the day | `end-day.ts` | `end_day()` function, all-or-nothing |
| Litres × price must match the bill (2% or ₹5) | `fuel.ts` (price ₹30-200/L, litres ≤ tank + 5) | `fuel_amount_matches` constraint |
| DTE optional, 0-2000 km | `validateDte()` in `start-day.ts` | `check (start_dte_km between 0 and 2000)` |
| Drivers cannot change vehicle, date, driver or verification | | `daily_log_rules()` |
| Drivers can only tick "received" on an advance | | `fuel_advance_rules()` |
| Always at least one active admin | | `keep_one_admin()` |
| Every change is recorded | | `audit_row()` trigger on all important tables -> `audit_logs` |
| Mistakes after submission go through a correction request | `corrections.ts` | `correction_requests` + admin-only update |

## Mileage from DTE (distance to empty)

The driver rarely fills a full tank, so classic tank-to-tank mileage is often unavailable. The car's dashboard shows **DTE**, the km it can still go on the fuel in the tank. The driver can type DTE at Start Day and End Day. Over a month:

```
km per litre = (km driven + DTE at the end - DTE at the start) / litres bought in between
```

Adding the change in DTE counts the fuel still sitting in the tank, so any fill pattern works. `v_dte_mileage` uses the first Start Day with a DTE reading and the last End Day with one, and only reports a figure when there are at least 5 litres and 50 km, so a few bad readings cannot produce a wild number.

## Monthly Excel export

On the Monthly tab, admins tap **Export**. `src/components/admin/export-button.tsx` loads the month's data from the views, and `src/lib/excel-export.ts` builds a workbook with daily logs, fuel fills, the monthly summary and the money balance. ExcelJS is loaded only on that tap, so the driver's app stays small.

## Run it locally (Windows)

```powershell
winget install OpenJS.NodeJS.LTS          # then reopen the terminal
git clone https://github.com/ADX-hub/family-vehicle-logbook
cd family-vehicle-logbook
npm install --legacy-peer-deps            # plain "npm install" fails on a peer-dependency conflict
npm run test                              # Vitest, all tests should pass
npm run dev                               # open the URL it prints
```

Other scripts: `npm run build`, `npm run lint`, `npm run format`, `npm run test:watch`.

## Testing

```powershell
npm run test
```

Tests live in `src/test/` and cover the pure logic in `src/lib`:

| File | Covers |
| --- | --- |
| `start-day.test.ts` | odometer and DTE validation, save-error messages (offline, duplicate day, database rule) |
| `auth-routing.test.ts` | role -> home route |
| `app-routing.test.tsx` | the "/" URL matches a real page, not "not found" |
| `corrections.test.ts` | building and applying correction requests |
| `money.test.ts` | rupee formatting, balances |
| `excel-export.test.ts` | workbook sheets and columns |

The database rules were tested separately with SQL scripts that log in as each role and check what they can see and change.

## Security notes

- `.env` holds only the Supabase URL and the **publishable** key. That key is meant to be public; RLS protects the data. The service role key is never in this repo or in the app.
- Public sign-ups are off. An admin creates each login, and new profiles start switched off until an admin turns them on.
- The vehicle's registration number is optional, kept only in the database, and never written in code.

## Working on this repo

`main` is connected to Lovable and the live app: every push to `main` syncs to Lovable. Make changes on a branch and merge through a pull request. Database changes are made in the Supabase SQL editor, not as migration files here.
