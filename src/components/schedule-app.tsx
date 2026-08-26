"use client";

import { useEffect, useMemo, useState, useTransition, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  approveCancelRequest,
  denyCancelRequest,
  deleteAppointment,
  updateAppointment,
  type AppointmentFormState,
  type SeriesScope,
} from "@/app/actions/appointments";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import { MerchantAppointmentWizard } from "@/components/merchant-appointment-wizard";
import {
  ScheduleCalendar,
  scheduleNavHref,
  shiftScheduleDate,
  weekRangeLabel,
  type ScheduleViewMode,
} from "@/components/schedule-calendar";
import type { ShopHoursDay } from "@/lib/availability";
import {
  formatTimeInTimeZone,
  formatTimeInputInTimeZone,
  formatYmdInTimeZone,
} from "@/lib/timezone";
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
  email: string | null;
  phone: string | null;
  isFlexible: boolean;
  notes: string | null;
  startAt: string;
  seriesId: string | null;
  seriesIndex: number | null;
  cancelRequestedAt: string | null;
  stylist: Stylist;
  service: Service;
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

const VIEW_OPTIONS: { id: ScheduleViewMode; label: string }[] = [
  { id: "week", label: "Week" },
  { id: "day", label: "Day" },
  { id: "list", label: "List" },
];

export function ScheduleApp(props: {
  shopSlug: string;
  shopName: string;
  shopTagline?: string | null;
  timeZone: string;
  /** Defaults to `/admin` for day navigation */
  dateBasePath?: string;
  dateYmd: string;
  view: ScheduleViewMode;
  shopHours: ShopHoursDay[];
  stylists: Stylist[];
  services: Service[];
  appointments: AppointmentRow[];
}) {
  const router = useRouter();
  const {
    shopSlug,
    shopName,
    shopTagline,
    timeZone,
    dateBasePath,
    dateYmd,
    view,
    shopHours,
    stylists,
    services,
    appointments,
  } = props;

  const formatTime = (iso: string) => formatTimeInTimeZone(new Date(iso), timeZone);
  const timeInputValue = (iso: string) => formatTimeInputInTimeZone(new Date(iso), timeZone);
  const ymdFromIso = (iso: string) => formatYmdInTimeZone(new Date(iso), timeZone);
  const pathForDates = dateBasePath ?? "/admin";
  const dateHref = (ymd: string, nextView: ScheduleViewMode = view) =>
    scheduleNavHref(pathForDates, ymd, nextView);
  const [editing, setEditing] = useState<AppointmentRow | null>(null);
  const [pendingDelete, setPendingDelete] = useState<AppointmentRow | null>(null);
  const [deleteScope, setDeleteScope] = useState<SeriesScope>("single");
  const [editSeriesScope, setEditSeriesScope] = useState<SeriesScope>("single");
  const [, startTransition] = useTransition();

  const [updateError, setUpdateError] = useState<string | null>(null);
  const [updateLoading, setUpdateLoading] = useState(false);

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

  const rangeLabel = view === "week" ? weekRangeLabel(dateYmd) : dayLabel;

  const dayAppointments = useMemo(
    () => appointments.filter((a) => ymdFromIso(a.startAt) === dateYmd),
    [appointments, dateYmd],
  );

  function shift(delta: number) {
    router.push(dateHref(shiftScheduleDate(dateYmd, view, delta)));
  }

  function onDelete(appointment: AppointmentRow, scope: SeriesScope) {
    startTransition(async () => {
      await deleteAppointment(shopSlug, appointment.id, scope);
      setPendingDelete(null);
      setDeleteScope("single");
      router.refresh();
    });
  }

  function onApproveCancel(appointment: AppointmentRow) {
    startTransition(async () => {
      await approveCancelRequest(shopSlug, appointment.id);
      setEditing(null);
      router.refresh();
    });
  }

  function onDenyCancel(appointment: AppointmentRow) {
    startTransition(async () => {
      await denyCancelRequest(shopSlug, appointment.id);
      setEditing(null);
      router.refresh();
    });
  }

  const defaultStylist = stylists[0]?.id ?? "";
  const defaultService = services[0]?.id ?? "";

  const [editStylistId, setEditStylistId] = useState(defaultStylist);
  const [editServiceId, setEditServiceId] = useState(defaultService);
  const [editDate, setEditDate] = useState("");
  const [editTime, setEditTime] = useState("");
  const [editFlexible, setEditFlexible] = useState(false);

  useEffect(() => {
    if (!editing) return;
    setEditStylistId(editing.stylist.id);
    setEditServiceId(editing.service.id);
    setEditDate(ymdFromIso(editing.startAt));
    setEditTime(timeInputValue(editing.startAt));
    setEditFlexible(editing.isFlexible);
    setEditSeriesScope("single");
    setUpdateError(null);
  }, [editing]);

  const isCalendar = view === "day" || view === "week";

  return (
    <main
      className={
        isCalendar
          ? "mx-auto flex w-full max-w-7xl flex-col gap-4 px-4 py-4 sm:px-6 sm:py-6"
          : pageMain.replace("max-w-6xl", "max-w-7xl")
      }
    >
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
          <div
            className="flex rounded-lg border border-zinc-300 p-0.5 dark:border-zinc-700"
            role="group"
            aria-label="Schedule view"
          >
            {VIEW_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => router.push(dateHref(dateYmd, opt.id))}
                className={`rounded-md px-2.5 py-1.5 text-xs font-medium transition ${
                  view === opt.id
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-800"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={() => shift(-1)} className={btn}>
            Previous
          </button>
          <input
            type="date"
            value={dateYmd}
            onChange={(e) => router.push(dateHref(e.target.value))}
            className={input}
          />
          <button type="button" onClick={() => shift(1)} className={btn}>
            Next
          </button>
        </div>
      </div>

      <p className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{rangeLabel}</p>

      {isCalendar ? (
        <div className="flex flex-col gap-6">
          <section className="flex flex-col">
            <div className="mb-3 flex shrink-0 items-center justify-between gap-3">
              <h2 className={cardTitle}>Calendar</h2>
              <span className="text-sm text-zinc-500 dark:text-zinc-400">
                {view === "week"
                  ? `${appointments.length} this week`
                  : `${dayAppointments.length} today`}
              </span>
            </div>
            {stylists.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/80 px-6 py-14 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950/50 dark:text-zinc-400">
                Add staff members to see them on the calendar.
              </div>
            ) : (
              <div className="flex flex-col">
                <ScheduleCalendar
                  view={view}
                  dateYmd={dateYmd}
                  timeZone={timeZone}
                  stylists={stylists}
                  shopHours={shopHours}
                  appointments={appointments}
                  onSelectAppointment={(a) => {
                    setUpdateError(null);
                    setEditing(a as AppointmentRow);
                  }}
                  onSelectDay={(ymd) => router.push(dateHref(ymd, "day"))}
                />
              </div>
            )}
          </section>

          <section className={card}>
            <MerchantAppointmentWizard
              shopSlug={shopSlug}
              stylists={stylists}
              services={services}
              defaultDateYmd={dateYmd}
            />
          </section>

          <p className="text-center text-xs text-zinc-500 dark:text-zinc-400">
            Staff use this page on your domain. Clients book at{" "}
            <Link href="/" className="underline">
              your shop homepage
            </Link>
            .
          </p>
        </div>
      ) : (
        <div className="grid gap-10 lg:grid-cols-5">
          <section className="flex min-h-0 flex-col lg:col-span-3">
            <>
              <div className="flex items-center justify-between gap-3">
                <h2 className={cardTitle}>Appointments</h2>
                <span className="text-sm text-zinc-500 dark:text-zinc-400">
                  {dayAppointments.length} today
                </span>
              </div>

              {dayAppointments.length === 0 ? (
                <div className="mt-6 rounded-2xl border border-dashed border-zinc-300 bg-zinc-50/80 px-6 py-14 text-center text-sm text-zinc-600 dark:border-zinc-700 dark:bg-zinc-950/50 dark:text-zinc-400">
                  No appointments yet for this day. Add one on the right.
                </div>
              ) : (
                <ul className="mt-6 space-y-3">
                  {dayAppointments.map((a) => (
                    <li key={a.id} className={card}>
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
                          {a.cancelRequestedAt ? (
                            <p className="mt-2 inline-flex rounded-lg border border-amber-300 bg-amber-50 px-2 py-1 text-xs font-medium text-amber-900 dark:border-amber-800 dark:bg-amber-950/50 dark:text-amber-100">
                              Cancellation requested
                            </p>
                          ) : null}
                          {a.phone ? (
                            <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{a.phone}</p>
                          ) : null}
                          {a.notes ? (
                            <p className="mt-2 rounded-lg bg-zinc-50 px-3 py-2 text-sm text-zinc-700 dark:bg-zinc-800/60 dark:text-zinc-300">
                              {a.notes}
                            </p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2 sm:flex-col">
                          {a.cancelRequestedAt ? (
                            <>
                              <button
                                type="button"
                                onClick={() => onApproveCancel(a)}
                                className="rounded-lg border border-amber-300 bg-amber-600 px-3 py-2 text-sm font-medium text-white hover:bg-amber-700"
                              >
                                Approve cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => onDenyCancel(a)}
                                className={btn}
                              >
                                Deny
                              </button>
                            </>
                          ) : null}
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
                            onClick={() => {
                              setDeleteScope("single");
                              setPendingDelete(a);
                            }}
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
            </>
          </section>

          <section className="lg:col-span-2">
            <div className="sticky top-8 space-y-8">
            <div className={card}>
              <MerchantAppointmentWizard
                shopSlug={shopSlug}
                stylists={stylists}
                services={services}
                defaultDateYmd={dateYmd}
              />
            </div>

            <p className={`text-center text-xs text-zinc-500 dark:text-zinc-400 ${isCalendar ? "mt-4" : ""}`}>
              Staff use this page on your domain. Clients book at{" "}
              <Link href="/" className="underline">
                your shop homepage
              </Link>
              .
            </p>
            </div>
          </section>
        </div>
      )}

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
            {editing.cancelRequestedAt ? (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50 p-3 dark:border-amber-900/50 dark:bg-amber-950/40">
                <p className="text-sm font-medium text-amber-950 dark:text-amber-100">
                  Customer requested cancellation
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => onApproveCancel(editing)}
                    className="rounded-lg border border-amber-300 bg-amber-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-amber-700"
                  >
                    Approve cancel
                  </button>
                  <button
                    type="button"
                    onClick={() => onDenyCancel(editing)}
                    className={btn}
                  >
                    Deny request
                  </button>
                </div>
              </div>
            ) : null}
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
                <span className={labelUpper}>Email</span>
                <input
                  name="email"
                  type="email"
                  defaultValue={editing.email ?? ""}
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
                defaultFlexible={editFlexible}
                excludeAppointmentId={editing.id}
              />
              {editing.seriesId ? (
                <fieldset className="space-y-2">
                  <legend className={labelUpper}>Apply changes to</legend>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="seriesScope"
                      value="single"
                      checked={editSeriesScope === "single"}
                      onChange={() => setEditSeriesScope("single")}
                    />
                    This appointment only
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      name="seriesScope"
                      value="series"
                      checked={editSeriesScope === "series"}
                      onChange={() => setEditSeriesScope("series")}
                    />
                    Entire recurring series
                  </label>
                </fieldset>
              ) : null}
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
              <div className="flex gap-2">
                <button type="submit" disabled={updateLoading || !editTime} className={btn}>
                  {updateLoading ? "Saving…" : "Save changes"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteScope("single");
                    setPendingDelete(editing);
                    setEditing(null);
                  }}
                  className="rounded-lg border border-red-300 px-3 py-2 text-sm font-medium text-red-700 transition hover:bg-red-50 dark:border-red-800 dark:text-red-400 dark:hover:bg-red-950/50"
                >
                  Delete
                </button>
              </div>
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
            {pendingDelete.seriesId ? (
              <fieldset className="mt-3 space-y-2">
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="deleteScope"
                    value="single"
                    checked={deleteScope === "single"}
                    onChange={() => setDeleteScope("single")}
                  />
                  This appointment only
                </label>
                <label className="flex items-center gap-2 text-sm">
                  <input
                    type="radio"
                    name="deleteScope"
                    value="series"
                    checked={deleteScope === "series"}
                    onChange={() => setDeleteScope("series")}
                  />
                  Entire recurring series
                </label>
              </fieldset>
            ) : null}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setPendingDelete(null);
                  setDeleteScope("single");
                }}
                className={btn}
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => onDelete(pendingDelete, deleteScope)}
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
