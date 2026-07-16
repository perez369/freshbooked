"use client";

import { useActionState, useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  deleteAppointment,
  updateAppointment,
  type AppointmentFormState,
} from "@/app/actions/appointments";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import {
  btn,
  card,
  cardTitle,
  input,
  labelUpper,
  navLink,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type Stylist = { id: string; name: string };
type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
};
export type AppointmentRow = {
  id: string;
  clientName: string;
  phone: string | null;
  notes: string | null;
  startAt: string;
  stylist: Stylist;
  service: Service;
};

function formatTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, {
    hour: "numeric",
    minute: "2-digit",
  });
}

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function timeInputValue(iso: string) {
  const d = new Date(iso);
  const h = String(d.getHours()).padStart(2, "0");
  const m = String(d.getMinutes()).padStart(2, "0");
  return `${h}:${m}`;
}

function ymdFromIso(iso: string) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

export function ScheduleApp(props: {
  shopSlug: string;
  shopName: string;
  shopTagline?: string | null;
  /** Defaults to `/admin` for day navigation */
  dateBasePath?: string;
  dateYmd: string;
  stylists: Stylist[];
  services: Service[];
  appointments: AppointmentRow[];
}) {
  const router = useRouter();
  const {
    shopSlug,
    shopName,
    shopTagline,
    dateBasePath,
    dateYmd,
    stylists,
    services,
    appointments,
  } = props;
  const pathForDates = dateBasePath ?? "/admin";
  const dateHref = (ymd: string) => `${pathForDates}?date=${ymd}`;
  const [editing, setEditing] = useState<AppointmentRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const [createState, createAction, createPending] = useActionState(
    createAppointment,
    {} as AppointmentFormState,
  );
  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);

  useEffect(() => {
    if (createState.ok) {
      router.refresh();
    }
  }, [createState.ok, router]);

  async function handleUpdateSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setUpdateError(null);
    setUpdateLoading(true);
    const form = e.currentTarget;
    const fd = new FormData(form);
    const r = await updateAppointment({} as AppointmentFormState, fd);
    setUpdateLoading(false);
    if (r.error) {
      setUpdateError(r.error);
      return;
    }
    if (r.ok) {
      setEditing(null);
      router.refresh();
    }
  }

  const dayLabel = useMemo(() => {
    const [y, m, d] = dateYmd.split("-").map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString(undefined, {
      weekday: "long",
      month: "long",
      day: "numeric",
      year: "numeric",
    });
  }, [dateYmd]);

  function shiftDay(delta: number) {
    const [y, m, d] = dateYmd.split("-").map(Number);
    const n = new Date(y, m - 1, d + delta);
    const yy = n.getFullYear();
    const mm = String(n.getMonth() + 1).padStart(2, "0");
    const dd = String(n.getDate()).padStart(2, "0");
    router.push(dateHref(`${yy}-${mm}-${dd}`));
  }

  function onDelete(id: string) {
    startTransition(async () => {
      await deleteAppointment(shopSlug, id);
      setPendingDelete(null);
      router.refresh();
    });
  }

  const defaultStylist = stylists[0]?.id ?? "";
  const defaultService = services[0]?.id ?? "";

  const [walkInStylistId, setWalkInStylistId] = useState(defaultStylist);
  const [walkInServiceId, setWalkInServiceId] = useState(defaultService);
  const [walkInTime, setWalkInTime] = useState("");

  const [editStylistId, setEditStylistId] = useState("");
  const [editServiceId, setEditServiceId] = useState("");
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");

  useEffect(() => {
    if (!editing) return;
    setEditStylistId(editing.stylist.id);
    setEditServiceId(editing.service.id);
    setEditDate(ymdFromIso(editing.startAt));
    setEditTime(timeInputValue(editing.startAt));
    setUpdateError(null);
  }, [editing]);

  return (
    <main className={pageMain}>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={pageTitle}>Staff schedule</h1>
          <p className={pageSubtitle}>
            {shopName}
            {shopTagline ? ` · ${shopTagline}` : ""} ·{" "}
            <Link href="/" className="font-medium text-zinc-800 hover:underline dark:text-zinc-200">
              Booking page
            </Link>
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => shiftDay(-1)} className={btn}>
            Previous
          </button>
          <input
            type="date"
            value={dateYmd}
            onChange={(e) => router.push(dateHref(e.target.value))}
            className={input}
          />
          <button type="button" onClick={() => shiftDay(1)} className={btn}>
            Next
          </button>
        </div>
      </div>

      <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{dayLabel}</p>

      <div className="grid gap-10 lg:grid-cols-5">
        <section className="lg:col-span-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className={cardTitle}>Appointments</h2>
            <span className="text-sm text-zinc-500 dark:text-zinc-400">
              {appointments.length} today
            </span>
          </div>

          {appointments.length === 0 ? (
            <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/80 px-6 py-14 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950/50 dark:text-zinc-400">
              No appointments yet for this day. Add one on the right.
            </div>
          ) : (
            <ul className="mt-6 space-y-3">
              {appointments.map((a) => (
                <li
                  key={a.id}
                  className={card}
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                        {formatTime(a.startAt)}
                        <span className="font-normal"> · {a.service.durationMinutes} min</span>
                      </p>
                      <p className="mt-1 text-base font-semibold text-zinc-900 dark:text-zinc-50">
                        {a.clientName}
                      </p>
                      <p className="text-sm text-zinc-600 dark:text-zinc-400">
                        {a.stylist.name} · {a.service.name} ({formatPrice(a.service.priceCents)})
                      </p>
                      {a.phone ? (
                        <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{a.phone}</p>
                      ) : null}
                      {a.notes ? (
                        <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300">
                          {a.notes}
                        </p>
                      ) : null}
                    </div>
                    <div className="flex shrink-0 gap-2 sm:flex-col">
                      <button
                        type="button"
                        onClick={() => {
                          setUpdateError(null);
                          setEditing(a);
                        }}
                        className={btn}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => setPendingDelete(a.id)}
                        className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/50"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-2">
          <div className="sticky top-8 space-y-8">
            <div className={card}>
              <h2 className={cardTitle}>Walk-in</h2>
              <form
                action={createAction}
                className="mt-3 flex flex-col gap-3"
                key={`new-${appointments.length}-${dateYmd}`}
              >
                <input type="hidden" name="shopSlug" value={shopSlug} />
                <input type="hidden" name="date" value={dateYmd} />
                <label>
                  <span className={labelUpper}>Client</span>
                  <input name="clientName" required className={input} />
                </label>
                <label>
                  <span className={labelUpper}>Phone (optional)</span>
                  <input name="phone" type="tel" className={input} />
                </label>
                <label>
                  <span className={labelUpper}>Stylist</span>
                  <select
                    name="stylistId"
                    required
                    value={walkInStylistId}
                    onChange={(e) => setWalkInStylistId(e.target.value)}
                    className={input}
                  >
                    {stylists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  <span className={labelUpper}>Service</span>
                  <select
                    name="serviceId"
                    required
                    value={walkInServiceId}
                    onChange={(e) => setWalkInServiceId(e.target.value)}
                    className={input}
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {s.durationMinutes} min ({formatPrice(s.priceCents)})
                      </option>
                    ))}
                  </select>
                </label>
                <AppointmentSlotPicker
                  shopSlug={shopSlug}
                  stylistId={walkInStylistId}
                  serviceId={walkInServiceId}
                  date={dateYmd}
                  time={walkInTime}
                  onDateChange={() => {}}
                  onTimeChange={setWalkInTime}
                  fixedDate
                />
                <label>
                  <span className={labelUpper}>Notes (optional)</span>
                  <textarea name="notes" rows={2} className={input} />
                </label>
                {createState.error ? (
                  <p className="text-sm text-red-600 dark:text-red-400">{createState.error}</p>
                ) : null}
                <button
                  type="submit"
                  disabled={createPending || !walkInTime}
                  className={btn}
                >
                  {createPending ? "Saving…" : "Add appointment"}
                </button>
              </form>
            </div>

            <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
              Staff use this page on your domain. Clients book at{" "}
              <Link href="/" className="underline">
                your shop homepage
              </Link>
              .
            </p>
          </div>
        </section>
      </div>

      {editing ? (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-h-[90vh] w-full max-w-md overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <div className="flex items-start justify-between gap-3">
              <h3 className={cardTitle}>Edit appointment</h3>
              <button type="button" onClick={() => setEditing(null)} className={navLink}>
                Close
              </button>
            </div>
            <form onSubmit={handleUpdateSubmit} className="mt-3 flex flex-col gap-3">
              <input type="hidden" name="shopSlug" value={shopSlug} />
              <input type="hidden" name="id" value={editing.id} />
              <label>
                <span className={labelUpper}>Client</span>
                <input
                  name="clientName"
                  required
                  defaultValue={editing.clientName}
                  className={input}
                />
              </label>
              <label>
                <span className={labelUpper}>Phone</span>
                <input
                  name="phone"
                  type="tel"
                  defaultValue={editing.phone ?? ""}
                  className={input}
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="col-span-2">
                  <span className={labelUpper}>Stylist</span>
                  <select
                    name="stylistId"
                    required
                    value={editStylistId}
                    onChange={(e) => setEditStylistId(e.target.value)}
                    className={input}
                  >
                    {stylists.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="col-span-2">
                  <span className={labelUpper}>Service</span>
                  <select
                    name="serviceId"
                    required
                    value={editServiceId}
                    onChange={(e) => setEditServiceId(e.target.value)}
                    className={input}
                  >
                    {services.map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.name} — {s.durationMinutes} min ({formatPrice(s.priceCents)})
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <AppointmentSlotPicker
                shopSlug={shopSlug}
                stylistId={editStylistId}
                serviceId={editServiceId}
                date={editDate}
                time={editTime}
                onDateChange={setEditDate}
                onTimeChange={setEditTime}
                excludeAppointmentId={editing.id}
              />
              <label>
                <span className={labelUpper}>Notes</span>
                <textarea
                  name="notes"
                  rows={2}
                  defaultValue={editing.notes ?? ""}
                  className={input}
                />
              </label>
              {updateError ? (
                <p className="text-sm text-red-600 dark:text-red-400">{updateError}</p>
              ) : null}
              <button type="submit" disabled={updateLoading || !editTime} className={btn}>
                {updateLoading ? "Saving…" : "Save changes"}
              </button>
            </form>
          </div>
        </div>
      ) : null}

      {pendingDelete ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          role="alertdialog"
          aria-modal="true"
        >
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-zinc-900 dark:text-zinc-50">
              Delete this appointment permanently?
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button type="button" onClick={() => setPendingDelete(null)} className={btn}>
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onDelete(pendingDelete)}
                className="rounded-lg border border-red-300 bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
