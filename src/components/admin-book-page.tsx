"use client";

import { useActionState, useState } from "react";
import {
  createAppointment,
  type AppointmentFormState,
} from "@/app/actions/appointments";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import {
  btn,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type Stylist = { id: string; name: string };
type Service = { id: string; name: string; durationMinutes: number; priceCents: number };

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, { style: "currency", currency: "USD" });
}

export function AdminBookPage(props: {
  shopSlug: string;
  stylists: Stylist[];
  services: Service[];
  defaultDateYmd: string;
}) {
  const { shopSlug, stylists, services, defaultDateYmd } = props;
  const [stylistId, setStylistId] = useState(stylists[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(defaultDateYmd);
  const [time, setTime] = useState("");
  const [state, action, pending] = useActionState(
    createAppointment,
    {} as AppointmentFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Book appointment</h1>
        <p className={pageSubtitle}>
          Create a booking on behalf of a client.
        </p>
      </div>

      <section className={`max-w-2xl ${card}`}>
        <h2 className={cardTitle}>Appointment details</h2>
        <p className={cardText}>Fill in the client and scheduling details below.</p>

        <form
          action={action}
          className="mt-4 grid gap-4 sm:grid-cols-2"
          key={state.ok ? "booked" : "form"}
        >
          <input type="hidden" name="shopSlug" value={shopSlug} />
          <label className="sm:col-span-2">
            <span className={labelUpper}>Client name</span>
            <input name="clientName" required autoComplete="off" className={input} />
          </label>
          <label>
            <span className={labelUpper}>Email</span>
            <input name="email" type="email" className={input} />
          </label>
          <label>
            <span className={labelUpper}>Phone</span>
            <input name="phone" type="tel" className={input} />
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
                <option key={s.id} value={s.id}>{s.name}</option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-2">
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
                  {s.name} — {s.durationMinutes} min · {formatPrice(s.priceCents)}
                </option>
              ))}
            </select>
          </label>

          <div className="sm:col-span-2">
            <AppointmentSlotPicker
              shopSlug={shopSlug}
              stylistId={stylistId}
              serviceId={serviceId}
              date={date}
              time={time}
              onDateChange={setDate}
              onTimeChange={setTime}
            />
          </div>

          <label className="sm:col-span-2">
            <span className={labelUpper}>Notes (optional)</span>
            <textarea name="notes" rows={3} className={input} />
          </label>
          {state.error ? (
            <p className="sm:col-span-2 text-sm text-red-600 dark:text-red-400">{state.error}</p>
          ) : null}
          {state.notice ? (
            <p className="sm:col-span-2 text-sm text-green-700 dark:text-green-400">{state.notice}</p>
          ) : null}
          <p className="sm:col-span-2 text-xs text-zinc-500 dark:text-zinc-400">
            Enter at least one contact method: email or phone.
          </p>
          {state.ok ? (
            <p className="sm:col-span-2 text-sm text-green-700 dark:text-green-400">
              Appointment booked.{" "}
              {state.managePath ? (
                <a href={state.managePath} className="underline">
                  View confirmation
                </a>
              ) : null}
            </p>
          ) : null}
          <div className="sm:col-span-2">
            <button type="submit" disabled={pending || !time} className={btn}>
              {pending ? "Booking…" : "Book appointment"}
            </button>
          </div>
        </form>
      </section>
    </main>
  );
}
