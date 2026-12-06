import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";

import { supabase } from "../../integrations/supabase/client";
import type { Enums } from "../../integrations/supabase/types";

type Role = Enums<"app_role">;
type FuelType = Enums<"fuel_type">;

const field = "h-11 w-full rounded-lg border border-input bg-background px-3 text-base";

function useSetup() {
  return useQuery({
    queryKey: ["admin-setup"],
    queryFn: async () => {
      const [people, vehicles, links] = await Promise.all([
        supabase
          .from("profiles")
          .select("id, full_name, phone, role, is_active")
          .order("full_name"),
        supabase
          .from("vehicles")
          .select(
            "id, name, model, make, fuel_type, tank_capacity_l, daily_km_alert, registration_no, is_active",
          )
          .order("name"),
        supabase.from("vehicle_drivers").select("vehicle_id, driver_id"),
      ]);
      for (const r of [people, vehicles, links]) if (r.error) throw r.error;
      return { people: people.data ?? [], vehicles: vehicles.data ?? [], links: links.data ?? [] };
    },
  });
}

function useRefresh() {
  const queryClient = useQueryClient();
  return () =>
    Promise.all(
      ["admin-setup", "admin-today", "admin-money", "admin-monthly"].map((k) =>
        queryClient.invalidateQueries({ queryKey: [k] }),
      ),
    );
}

export function SetupTab({ myId }: { myId: string }) {
  const setup = useSetup();
  if (setup.isLoading) return <p className="text-muted-foreground">Loading…</p>;
  if (setup.error || !setup.data)
    return <p className="text-destructive">Could not load. Please refresh.</p>;
  const { people, vehicles, links } = setup.data;

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="text-lg font-semibold">People</h2>
        <details className="rounded-xl border border-border p-4 text-sm">
          <summary className="cursor-pointer font-medium">How to add a new person</summary>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-muted-foreground">
            <li>Supabase → Authentication → Users → Add user → Create new user.</li>
            <li>Type their email and a password, tick Auto Confirm User, and create.</li>
            <li>
              They appear below as "Switched off". Set their role, switch them on, and (for a
              driver) tick the vehicle.
            </li>
          </ol>
          <p className="mt-2 text-muted-foreground">
            Changing driver: switch the old driver off and untick the vehicle. Their past records
            stay.
          </p>
        </details>
        {people.map((p) => (
          <PersonCard
            key={p.id}
            person={p}
            isMe={p.id === myId}
            vehicles={vehicles}
            assigned={links.filter((l) => l.driver_id === p.id).map((l) => l.vehicle_id)}
          />
        ))}
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Vehicles</h2>
        {vehicles.map((v) => (
          <VehicleForm key={v.id} vehicle={v} />
        ))}
        <VehicleForm vehicle={null} />
      </section>
    </div>
  );
}

type Person = {
  id: string;
  full_name: string;
  phone: string | null;
  role: Role;
  is_active: boolean;
};

function PersonCard({
  person,
  isMe,
  vehicles,
  assigned,
}: {
  person: Person;
  isMe: boolean;
  vehicles: { id: string; name: string }[];
  assigned: string[];
}) {
  const refresh = useRefresh();
  const [name, setName] = useState(person.full_name);
  const [phone, setPhone] = useState(person.phone ?? "");

  const save = useMutation({
    mutationFn: async (
      patch: Partial<Pick<Person, "full_name" | "phone" | "role" | "is_active">>,
    ) => {
      const { error } = await supabase.from("profiles").update(patch).eq("id", person.id);
      if (error) throw error;
    },
    onSettled: refresh,
  });
  const assign = useMutation({
    mutationFn: async ({ vehicleId, on }: { vehicleId: string; on: boolean }) => {
      const { error } = on
        ? await supabase
            .from("vehicle_drivers")
            .insert({ vehicle_id: vehicleId, driver_id: person.id })
        : await supabase
            .from("vehicle_drivers")
            .delete()
            .eq("vehicle_id", vehicleId)
            .eq("driver_id", person.id);
      if (error) throw error;
    },
    onSettled: refresh,
  });
  const err = save.error ?? assign.error;
  const phoneBad = phone.trim() !== "" && !/^[0-9+ ]{10,15}$/.test(phone.trim());
  const nameChanged = name.trim() !== person.full_name || phone.trim() !== (person.phone ?? "");

  return (
    <div
      className={`space-y-3 rounded-xl border p-4 ${person.is_active ? "border-border" : "border-dashed border-input opacity-90"}`}
    >
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">
          {person.full_name} {isMe && <span className="text-xs text-muted-foreground">(you)</span>}
        </p>
        <span className={`text-xs ${person.is_active ? "text-foreground" : "text-destructive"}`}>
          {person.is_active ? "● On" : "○ Switched off"}
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <input
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          className={field}
          aria-label="Name"
        />
        <input
          value={phone}
          inputMode="tel"
          placeholder="Phone (optional)"
          onChange={(e) => setPhone(e.target.value.replace(/[^0-9+ ]/g, "").slice(0, 15))}
          className={field}
          aria-label="Phone"
        />
      </div>
      {phoneBad && (
        <p className="text-sm text-destructive">Phone needs 10 to 15 digits, or leave it blank.</p>
      )}
      {nameChanged && (
        <button
          type="button"
          disabled={save.isPending || name.trim().length < 2 || phoneBad}
          onClick={() => save.mutate({ full_name: name.trim(), phone: phone.trim() || null })}
          className="h-10 w-full rounded-lg border border-input text-sm font-medium"
        >
          Save name / phone
        </button>
      )}

      <div className="grid grid-cols-2 gap-2">
        <select
          value={person.role}
          disabled={save.isPending || isMe}
          onChange={(e) => save.mutate({ role: e.target.value as Role })}
          className={field}
          aria-label="Role"
        >
          <option value="admin">Admin (full control)</option>
          <option value="driver">Driver</option>
          <option value="viewer">Viewer (read only)</option>
        </select>
        <button
          type="button"
          disabled={save.isPending || isMe}
          onClick={() => save.mutate({ is_active: !person.is_active })}
          className={`h-11 rounded-lg text-sm font-semibold ${
            person.is_active ? "border border-input" : "bg-primary text-primary-foreground"
          }`}
        >
          {person.is_active ? "Switch off" : "Switch on"}
        </button>
      </div>

      {person.role === "driver" && (
        <div className="space-y-1">
          <p className="text-xs text-muted-foreground">Can log for:</p>
          {vehicles.map((v) => (
            <label key={v.id} className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                className="h-5 w-5"
                checked={assigned.includes(v.id)}
                disabled={assign.isPending}
                onChange={(e) => assign.mutate({ vehicleId: v.id, on: e.target.checked })}
              />
              {v.name}
            </label>
          ))}
        </div>
      )}
      {err && <p className="text-sm text-destructive">{err.message}</p>}
    </div>
  );
}

type Vehicle = {
  id: string;
  name: string;
  model: string;
  make: string;
  fuel_type: FuelType;
  tank_capacity_l: number | null;
  daily_km_alert: number;
  registration_no: string | null;
  is_active: boolean;
};

function VehicleForm({ vehicle }: { vehicle: Vehicle | null }) {
  const refresh = useRefresh();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(vehicle?.name ?? "");
  const [make, setMake] = useState(vehicle?.make ?? "Mahindra");
  const [model, setModel] = useState(vehicle?.model ?? "");
  const [fuel, setFuel] = useState<FuelType>(vehicle?.fuel_type ?? "diesel");
  const [tank, setTank] = useState(
    vehicle?.tank_capacity_l != null ? String(vehicle.tank_capacity_l) : "",
  );
  const [alertKm, setAlertKm] = useState(String(vehicle?.daily_km_alert ?? 300));
  const [reg, setReg] = useState(vehicle?.registration_no ?? "");
  const [active, setActive] = useState(vehicle?.is_active ?? true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  async function handleSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (name.trim().length < 1 || model.trim().length < 1)
      return setError("Name and model are needed.");
    if (!(Number(alertKm) > 0)) return setError("Daily km alert must be more than 0.");
    setSaving(true);
    setError(null);
    const row = {
      name: name.trim().slice(0, 40),
      make: make.trim() || "Mahindra",
      model: model.trim(),
      fuel_type: fuel,
      tank_capacity_l: tank ? Number(tank) : null,
      daily_km_alert: Math.round(Number(alertKm)),
      registration_no: reg.trim() ? reg.trim().toUpperCase().replace(/\s+/g, "") : null,
      is_active: active,
    };
    const { error: saveError } = vehicle
      ? await supabase.from("vehicles").update(row).eq("id", vehicle.id)
      : await supabase.from("vehicles").insert(row);
    setSaving(false);
    if (saveError) return setError(saveError.message);
    setOpen(false);
    await refresh();
  }

  if (!open) {
    return vehicle ? (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="flex w-full items-center justify-between rounded-xl border border-border p-4 text-left"
      >
        <span>
          <span className="block font-semibold">🚙 {vehicle.name}</span>
          <span className="block text-sm text-muted-foreground">
            {vehicle.make} {vehicle.model} · {vehicle.fuel_type}
            {vehicle.tank_capacity_l ? ` · ${vehicle.tank_capacity_l} L` : ""} · alert above{" "}
            {vehicle.daily_km_alert} km/day
            {!vehicle.is_active && " · not in use"}
          </span>
        </span>
        <span className="text-sm text-muted-foreground">Edit</span>
      </button>
    ) : (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="h-11 w-full rounded-lg border border-dashed border-input text-sm font-medium"
      >
        + Add vehicle
      </button>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-2 rounded-xl border border-border p-4 text-sm">
      <p className="font-semibold">{vehicle ? `Edit ${vehicle.name}` : "New vehicle"}</p>
      <label className="block space-y-1">
        <span>Nickname (shown in the app)</span>
        <input
          value={name}
          maxLength={40}
          onChange={(e) => setName(e.target.value)}
          className={field}
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <label className="space-y-1">
          <span>Make</span>
          <input value={make} onChange={(e) => setMake(e.target.value)} className={field} />
        </label>
        <label className="space-y-1">
          <span>Model</span>
          <input value={model} onChange={(e) => setModel(e.target.value)} className={field} />
        </label>
        <label className="space-y-1">
          <span>Fuel</span>
          <select
            value={fuel}
            onChange={(e) => setFuel(e.target.value as FuelType)}
            className={field}
          >
            <option value="diesel">Diesel</option>
            <option value="petrol">Petrol</option>
            <option value="cng">CNG</option>
            <option value="electric">Electric</option>
          </select>
        </label>
        <label className="space-y-1">
          <span>Tank (litres)</span>
          <input
            inputMode="decimal"
            value={tank}
            onChange={(e) => setTank(e.target.value.replace(/[^\d.]/g, "").slice(0, 5))}
            className={field}
          />
        </label>
        <label className="space-y-1">
          <span>Flag days above (km)</span>
          <input
            inputMode="numeric"
            value={alertKm}
            onChange={(e) => setAlertKm(e.target.value.replace(/\D/g, "").slice(0, 4))}
            className={field}
          />
        </label>
        <label className="space-y-1">
          <span>Registration (optional, private)</span>
          <input
            value={reg}
            maxLength={15}
            onChange={(e) => setReg(e.target.value)}
            className={field}
          />
        </label>
      </div>
      {vehicle && (
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            className="h-5 w-5"
            checked={active}
            onChange={(e) => setActive(e.target.checked)}
          />
          In use
        </label>
      )}
      {error && <p className="text-destructive">{error}</p>}
      <div className="grid grid-cols-3 gap-2">
        <button
          type="button"
          onClick={() => setOpen(false)}
          className="h-11 rounded-lg border border-input"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={saving}
          className="col-span-2 h-11 rounded-lg bg-primary font-semibold text-primary-foreground disabled:opacity-50"
        >
          {saving ? "…" : "Save"}
        </button>
      </div>
    </form>
  );
}
