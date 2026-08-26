"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  type AppointmentFormState,
} from "@/app/actions/appointments";
import type {
  RecurrenceMode,
  RecurrenceOccurrenceCount,
  WeeklyRecurrenceRangeMode,
} from "@/lib/appointment-recurrence";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import { SelectionCard } from "@/components/booking-step-ui";
import { SmsConsentField } from "@/components/sms-consent-field";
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
  defaultEmail?: string;
  defaultPhone?: string;
  preview?: boolean;
}) {
  const {
    shopSlug,
    stylists,
    services,
    defaultDateYmd,
    defaultClientName,
    defaultEmail,
    defaultPhone,
    preview = false,
  } = props;
  const router = useRouter();
  const [stylistId, setStylistId] = useState(stylists[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(defaultDateYmd);
  const [time, setTime] = useState("");
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const [smsConsent, setSmsConsent] = useState(false);
  const phoneProvided = Boolean(phone.trim());
  const [recurrenceMode, setRecurrenceMode] = useState<RecurrenceMode>("none");
  const [rangeMode, setRangeMode] = useState<WeeklyRecurrenceRangeMode>("count");
  const [occurrenceCount, setOccurrenceCount] = useState<RecurrenceOccurrenceCount>(4);
  const [recurrenceEndDate, setRecurrenceEndDate] = useState("");
  const [selectedWaitlistSlot, setSelectedWaitlistSlot] = useState(false);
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
        <input type="hidden" name="smsConsentRequired" value="on" />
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
            <span className={labelUpper}>Email</span>
            <input
              name="email"
              type="email"
              autoComplete="email"
              defaultValue={defaultEmail ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Phone</span>
            <input
              name="phone"
              type="tel"
              autoComplete="tel"
              value={phone}
              onChange={(e) => {
                const next = e.target.value;
                setPhone(next);
                if (!next.trim()) setSmsConsent(false);
              }}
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
          onSelectedSlotFlexibleChange={(isFlexible) => {
            setSelectedWaitlistSlot(isFlexible);
            if (isFlexible) {
              setRecurrenceMode("none");
            }
          }}
        />

        <div className="space-y-3">
          <p className={labelUpper}>Repeat</p>
          {selectedWaitlistSlot ? (
            <p className="text-sm text-zinc-600 dark:text-zinc-400">
              Waitlist slots can only be booked as one-time appointments.
            </p>
          ) : (
            <>
              <ul className="grid gap-2 sm:grid-cols-2">
                <li>
                  <SelectionCard
                    title="One time"
                    subtitle="Single appointment"
                    selected={recurrenceMode === "none"}
                    onClick={() => setRecurrenceMode("none")}
                  />
                </li>
                <li>
                  <SelectionCard
                    title="Weekly"
                    subtitle="Same day and time each week"
                    selected={recurrenceMode === "weekly"}
                    onClick={() => setRecurrenceMode("weekly")}
                  />
                </li>
              </ul>
              {recurrenceMode === "weekly" ? (
                <div className="space-y-3">
                  <ul className="grid gap-2 sm:grid-cols-2">
                    <li>
                      <SelectionCard
                        title="How many weeks"
                        subtitle="Pick 4, 8, or 12 weeks"
                        selected={rangeMode === "count"}
                        onClick={() => setRangeMode("count")}
                      />
                    </li>
                    <li>
                      <SelectionCard
                        title="Set end date"
                        subtitle="Repeat weekly until a date"
                        selected={rangeMode === "end_date"}
                        onClick={() => setRangeMode("end_date")}
                      />
                    </li>
                  </ul>
                  {rangeMode === "count" ? (
                    <div className="grid grid-cols-3 gap-2">
                      {([4, 8, 12] as const).map((count) => (
                        <SelectionCard
                          key={count}
                          title={`${count} weeks`}
                          selected={occurrenceCount === count}
                          onClick={() => setOccurrenceCount(count)}
                        />
                      ))}
                    </div>
                  ) : (
                    <label>
                      <span className={labelUpper}>End date</span>
                      <input
                        type="date"
                        value={recurrenceEndDate}
                        onChange={(e) => setRecurrenceEndDate(e.target.value)}
                        className={input}
                      />
                    </label>
                  )}
                </div>
              ) : null}
            </>
          )}
          <input
            type="hidden"
            name="recurrenceMode"
            value={selectedWaitlistSlot ? "none" : recurrenceMode}
          />
          {!selectedWaitlistSlot && recurrenceMode === "weekly" && rangeMode === "count" ? (
            <input type="hidden" name="occurrenceCount" value={occurrenceCount} />
          ) : null}
          {!selectedWaitlistSlot && recurrenceMode === "weekly" ? (
            <input type="hidden" name="weeklyRangeMode" value={rangeMode} />
          ) : null}
          {!selectedWaitlistSlot && recurrenceMode === "weekly" && rangeMode === "end_date" ? (
            <input type="hidden" name="recurrenceEndDate" value={recurrenceEndDate} />
          ) : null}
        </div>

        <label>
          <span className={labelUpper}>Notes (optional)</span>
          <textarea name="notes" rows={2} className={input} />
        </label>

        {phoneProvided ? (
          <SmsConsentField
            name="smsConsent"
            checked={smsConsent}
            onChange={setSmsConsent}
            required
          />
        ) : null}

        {state.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        {state.notice ? (
          <p className="text-sm text-green-700 dark:text-green-400">{state.notice}</p>
        ) : null}
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Add at least an email or phone so we can reach you.
        </p>
        <button
          type="submit"
          disabled={
            pending ||
            !time ||
            (phoneProvided && !smsConsent) ||
            (!selectedWaitlistSlot &&
              recurrenceMode === "weekly" &&
              rangeMode === "end_date" &&
              !recurrenceEndDate)
          }
          className={btn}
        >
          {pending ? "Booking…" : "Book appointment"}
        </button>
      </form>
    </section>
  );
}
