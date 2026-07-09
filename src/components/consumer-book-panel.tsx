"use client";

import { useActionState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  type AppointmentFormState,
} from "@/app/actions/appointments";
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
  preview?: boolean;
}) {
  const { shopSlug, stylists, services, defaultDateYmd, preview = false } = props;
  const router = useRouter();
  const [state, action, pending] = useActionState(
    createAppointment,
    {} as AppointmentFormState,
  );

  useEffect(() => {
    if (state.ok && state.managePath) {
      router.push(state.managePath);
    }
  }, [state.ok, state.managePath, router]);

  const defaultStylist = stylists[0]?.id ?? "";
  const defaultService = services[0]?.id ?? "";

  if (preview) {
    return (
      <section className={card}>
        <h2 className={cardTitle}>Book appointment</h2>
        <p className={cardText}>
          When you confirm, you can change or cancel from your confirmation page.
        </p>
        <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="min-w-[12rem] flex-1">
            <span className={labelUpper}>Your name</span>
            <input disabled defaultValue="Jane Doe" className={input} />
          </label>
          <label className="min-w-[10rem] flex-1">
            <span className={labelUpper}>Phone (optional)</span>
            <input disabled defaultValue="(555) 555-5555" className={input} />
          </label>
          <label className="w-40">
            <span className={labelUpper}>Date</span>
            <input disabled type="date" defaultValue={defaultDateYmd} className={input} />
          </label>
          <label className="w-32">
            <span className={labelUpper}>Time</span>
            <input disabled type="time" defaultValue="10:00" className={input} />
          </label>
          <label className="min-w-[10rem] flex-1">
            <span className={labelUpper}>Stylist</span>
            <select disabled defaultValue={defaultStylist} className={input}>
              {stylists.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </label>
          <label className="min-w-[12rem] flex-1">
            <span className={labelUpper}>Service</span>
            <select disabled defaultValue={defaultService} className={input}>
              {services.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} — {s.durationMinutes} min · {formatPrice(s.priceCents)}
                </option>
              ))}
            </select>
          </label>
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

      <form
        action={action}
        className="mt-3 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end"
        key={state.ok ? "sent" : "idle"}
      >
        <input type="hidden" name="shopSlug" value={shopSlug} />
        <label className="min-w-[12rem] flex-1">
          <span className={labelUpper}>Your name</span>
          <input name="clientName" required autoComplete="name" className={input} />
        </label>
        <label className="min-w-[10rem] flex-1">
          <span className={labelUpper}>Phone (optional)</span>
          <input name="phone" type="tel" autoComplete="tel" className={input} />
        </label>
        <label className="w-40">
          <span className={labelUpper}>Date</span>
          <input
            name="date"
            type="date"
            required
            defaultValue={defaultDateYmd}
            className={input}
          />
        </label>
        <label className="w-32">
          <span className={labelUpper}>Time</span>
          <input
            name="time"
            type="time"
            required
            defaultValue="10:00"
            className={input}
          />
        </label>
        <label className="min-w-[10rem] flex-1">
          <span className={labelUpper}>Stylist</span>
          <select name="stylistId" required defaultValue={defaultStylist} className={input}>
            {stylists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-[12rem] flex-1">
          <span className={labelUpper}>Service</span>
          <select name="serviceId" required defaultValue={defaultService} className={input}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} — {s.durationMinutes} min · {formatPrice(s.priceCents)}
              </option>
            ))}
          </select>
        </label>
        <label className="min-w-full flex-1 sm:min-w-[16rem]">
          <span className={labelUpper}>Notes (optional)</span>
          <textarea name="notes" rows={2} className={input} />
        </label>
        {state.error ? (
          <p className="w-full text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        <button type="submit" disabled={pending} className={btn}>
          {pending ? "Booking…" : "Book appointment"}
        </button>
      </form>
    </section>
  );
}
