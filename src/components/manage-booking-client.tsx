"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useActionState } from "react";
import {
  cancelAppointmentByToken,
  updateAppointmentByToken,
  type AppointmentFormState,
} from "@/app/actions/appointments";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import type { CancellationPolicy } from "@/lib/cancellation-policy";
import {
  cancellationCutoffMessage,
  isWithinCancellationCutoff,
} from "@/lib/cancellation-policy";
import { formatTimeInputInTimeZone, formatYmdInTimeZone } from "@/lib/timezone";
import { btn, card, cardTitle, input, labelUpper, pageMain, pageSubtitle, pageTitle } from "@/lib/ui-classes";

type Stylist = { id: string; name: string };
type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function timeInputValue(iso: string, timeZone: string) {
  return formatTimeInputInTimeZone(new Date(iso), timeZone);
}

function ymdFromIso(iso: string, timeZone: string) {
  return formatYmdInTimeZone(new Date(iso), timeZone);
}

export function ManageBookingClient(props: {
  appointmentId: string;
  manageToken: string;
  shopSlug: string;
  shopName: string;
  timeZone: string;
  clientName: string;
  email: string | null;
  phone: string | null;
  isFlexible: boolean;
  notes: string | null;
  startAtIso: string;
  stylistId: string;
  serviceId: string;
  stylists: Stylist[];
  services: Service[];
  cancellationPolicy: CancellationPolicy;
  cancellationMinHoursBefore: number;
  cancelRequestedAt: string | null;
}) {
  const router = useRouter();
  const {
    appointmentId,
    manageToken,
    shopName,
    shopSlug,
    timeZone,
    clientName,
    email,
    phone,
    notes,
    startAtIso,
    stylists,
    services,
    cancellationPolicy,
    cancellationMinHoursBefore,
  } = props;

  const [stylistId, setStylistId] = useState(props.stylistId);
  const [serviceId, setServiceId] = useState(props.serviceId);
  const [date, setDate] = useState(ymdFromIso(startAtIso, timeZone));
  const [time, setTime] = useState(timeInputValue(startAtIso, timeZone));
  const [isFlexible] = useState(props.isFlexible);
  const [updateState, updateAction, updatePending] = useActionState(
    updateAppointmentByToken,
    {} as AppointmentFormState,
  );
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [cancelError, setCancelError] = useState<string | null>(null);
  const [cancelPendingLocal, setCancelPendingLocal] = useState(
    Boolean(props.cancelRequestedAt),
  );
  const [, startTransition] = useTransition();
  const [cancelBusy, setCancelBusy] = useState(false);

  const withinCutoff = isWithinCancellationCutoff(
    new Date(startAtIso),
    cancellationMinHoursBefore,
  );
  const canCancelOnline =
    cancellationPolicy !== "disallow" && !cancelPendingLocal && withinCutoff;
  const showCancelBlocked =
    cancellationPolicy !== "disallow" && !cancelPendingLocal && !withinCutoff;
  const needsApproval = cancellationPolicy === "require_approval";

  function onCancelConfirm() {
    setCancelError(null);
    setCancelBusy(true);
    startTransition(async () => {
      const result = await cancelAppointmentByToken(manageToken);
      setCancelBusy(false);
      setDeleteOpen(false);
      if (result.error) {
        setCancelError(result.error);
        return;
      }
      if (result.outcome === "deleted") {
        router.push("/?cancelled=1");
        return;
      }
      setCancelPendingLocal(true);
      router.refresh();
    });
  }

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Your appointment</h1>
        <p className={pageSubtitle}>{shopName}</p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Details</h2>
        <form action={updateAction} className="mt-3 space-y-4">
          <input type="hidden" name="manageToken" value={manageToken} />
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={labelUpper}>Name</span>
              <input
                name="clientName"
                required
                defaultValue={clientName}
                className={input}
              />
            </label>
            <label>
              <span className={labelUpper}>Email</span>
              <input
                name="email"
                type="email"
                defaultValue={email ?? ""}
                className={input}
              />
            </label>
            <label>
              <span className={labelUpper}>Phone</span>
              <input
                name="phone"
                type="tel"
                defaultValue={phone ?? ""}
                className={input}
              />
            </label>
            <label>
              <span className={labelUpper}>Stylist</span>
              <select
                name="stylistId"
                required
                value={stylistId}
                onChange={(e) => setStylistId(e.target.value)}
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
                value={serviceId}
                onChange={(e) => setServiceId(e.target.value)}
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
            stylistId={stylistId}
            serviceId={serviceId}
            date={date}
            time={time}
            onDateChange={setDate}
            onTimeChange={setTime}
            defaultFlexible={isFlexible}
            excludeAppointmentId={appointmentId}
          />
          <label className="min-w-full flex-1 sm:min-w-[16rem]">
            <span className={labelUpper}>Notes</span>
            <textarea
              name="notes"
              rows={2}
              defaultValue={notes ?? ""}
              className={input}
            />
          </label>
          {updateState.error ? (
            <p className="w-full text-sm text-red-600 dark:text-red-400">{updateState.error}</p>
          ) : null}
          <p className="w-full text-xs text-zinc-500 dark:text-zinc-400">
            Please keep at least an email or phone number on file.
          </p>
          {updateState.ok ? (
            <p className="w-full text-sm text-green-700 dark:text-green-400">Saved.</p>
          ) : null}
          <button type="submit" disabled={updatePending} className={btn}>
            {updatePending ? "Saving…" : "Save changes"}
          </button>
        </form>
      </section>

      <div className="border-t border-zinc-200 pt-4 dark:border-zinc-800">
        {cancelPendingLocal ? (
          <p className="text-sm text-amber-800 dark:text-amber-200">
            Cancellation requested. Waiting for {shopName} to approve.
          </p>
        ) : cancellationPolicy === "disallow" ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            Online cancellation is not available. Contact {shopName} if you need to cancel.
          </p>
        ) : showCancelBlocked ? (
          <p className="text-sm text-zinc-500 dark:text-zinc-400">
            {cancellationCutoffMessage(cancellationMinHoursBefore)}
          </p>
        ) : canCancelOnline ? (
          <button
            type="button"
            onClick={() => setDeleteOpen(true)}
            className="text-sm font-medium text-red-600 hover:underline dark:text-red-400"
          >
            {needsApproval ? "Request cancellation" : "Cancel appointment"}
          </button>
        ) : null}
        {cancelError ? (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{cancelError}</p>
        ) : null}
      </div>

      <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="font-medium text-zinc-800 hover:underline dark:text-zinc-200">
          Back to {shopName}
        </Link>
      </p>

      {deleteOpen ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-sm rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900">
            <p className="text-sm text-zinc-900 dark:text-zinc-50">
              {needsApproval
                ? "Request cancellation of this appointment? The shop will need to approve."
                : "Cancel this appointment?"}
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeleteOpen(false)}
                disabled={cancelBusy}
                className={btn}
              >
                Keep
              </button>
              <button
                type="button"
                onClick={onCancelConfirm}
                disabled={cancelBusy}
                className="rounded-lg border border-red-300 bg-red-600 px-3 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-50"
              >
                {cancelBusy
                  ? "Working…"
                  : needsApproval
                    ? "Request cancellation"
                    : "Cancel appointment"}
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </main>
  );
}
