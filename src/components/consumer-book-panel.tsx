"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  type AppointmentFormState,
} from "@/app/actions/appointments";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import { btn, card, cardText, cardTitle, input, labelUpper } from "@/lib/ui-classes";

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

export function ConsumerBookPanel(props: {
  shopSlug: string;
  stylists: Stylist[];
  services: Service[];
  defaultDateYmd: string;
  defaultClientName?: string;
  preview?: boolean;
}) {
  const {
    shopSlug,
    stylists,
    services,
    defaultDateYmd,
    defaultClientName,
    preview = false,
  } = props;
  const router = useRouter();
  const [stylistId, setStylistId] = useState(stylists[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(defaultDateYmd);
  const [time, setTime] = useState("");
  const [state, action, pending] = useActionState(
    createAppointment,
    {} as AppointmentFormState,
  );

  useEffect(() => {
    if (state.ok && state.managePath) {
      router.push(state.managePath);
    }
  }, [state.ok, state.managePath, router]);

  if (preview) {
    return (
      <section className={card}>
        <h2 className={cardTitle}>Book appointment</h2>
        <p className={cardText}>
          When you confirm, you can change or cancel from your confirmation page.
        </p>
        <div className="mt-3 space-y-3">
          <label className="block max-w-xs">
            <span className={labelUpper}>Stylist</span>
            <select disabled defaultValue={stylistId} className={input}>
              {stylists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="block max-w-md">
            <span className={labelUpper}>Service</span>
            <select disabled defaultValue={serviceId} className={input}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.durationMinutes} min · {formatPrice(s.priceCents)}
                </option>
              ))}
            </select>
          </label>
          <AppointmentSlotPicker
            shopSlug={shopSlug}
            stylistId={stylistId}
            serviceId={serviceId}
            date={date}
            time={time}
            onDateChange={setDate}
            onTimeChange={setTime}
            disabled
          />
          <button type="button" disabled className={btn}>
            Book appointment
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className={card}>
      <h2 className={cardTitle}>Book appointment</h2>
      <p className={cardText}>
        When you confirm, you can change or cancel from your confirmation page.
      </p>

      <form action={action} className="mt-3 space-y-4" key={state.ok ? "sent" : "idle"}>
        <input type="hidden" name="shopSlug" value={shopSlug} />
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className={labelUpper}>Your name</span>
            <input
              name="clientName"
              required
              autoComplete="name"
              defaultValue={defaultClientName ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Phone (optional)</span>
            <input name="phone" type="tel" autoComplete="tel" className={input} />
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
                  {s.name} — {s.durationMinutes} min · {formatPrice(s.priceCents)}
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
        />

        <label>
          <span className={labelUpper}>Notes (optional)</span>
          <textarea name="notes" rows={2} className={input} />
        </label>

        {state.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        <button type="submit" disabled={pending || !time} className={btn}>
          {pending ? "Booking…" : "Book appointment"}
        </button>
      </form>
    </section>
  );
}
