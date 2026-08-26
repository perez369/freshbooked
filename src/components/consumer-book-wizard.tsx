"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  type AppointmentFormState,
} from "@/app/actions/appointments";
import type { RecurrenceMode, RecurrenceOccurrenceCount } from "@/lib/appointment-recurrence";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import {
  BookingRepeatStep,
  BookingStepIndicator,
  formatPrice,
  SelectionCard,
} from "@/components/booking-step-ui";
import { SmsConsentField } from "@/components/sms-consent-field";
import { type WeeklyRecurrenceRangeMode } from "@/lib/appointment-recurrence";
import { btn, btnSm, card, cardText, cardTitle, input, labelUpper } from "@/lib/ui-classes";

type Stylist = { id: string; name: string };
type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
};

type WizardStep = "staff" | "service" | "datetime" | "client" | "repeat" | "confirm";

const STEPS: { id: WizardStep; label: string }[] = [
  { id: "staff", label: "Staff" },
  { id: "service", label: "Service" },
  { id: "datetime", label: "Date & time" },
  { id: "client", label: "Your details" },
  { id: "repeat", label: "Repeat" },
  { id: "confirm", label: "Confirm" },
];

export function ConsumerBookWizard(props: {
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
  const [step, setStep] = useState<WizardStep>("staff");
  const [stylistId, setStylistId] = useState(stylists[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(defaultDateYmd);
  const [time, setTime] = useState("10:00");
  const [clientName, setClientName] = useState(defaultClientName ?? "");
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [phone, setPhone] = useState(defaultPhone ?? "");
  const [smsConsent, setSmsConsent] = useState(false);
  const [recurrenceMode, setRecurrenceMode] = useState<RecurrenceMode>("none");
  const phoneProvided = Boolean(phone.trim());
  const canContinueFromClient =
    Boolean(clientName.trim()) &&
    (Boolean(email.trim()) || phoneProvided) &&
    (!phoneProvided || smsConsent);
  const [rangeMode, setRangeMode] = useState<WeeklyRecurrenceRangeMode>("count");
  const [occurrenceCount, setOccurrenceCount] = useState<RecurrenceOccurrenceCount>(4);
  const [recurrenceEndDate, setRecurrenceEndDate] = useState("");
  const [selectedWaitlistSlot, setSelectedWaitlistSlot] = useState(false);
  const [waitlistEnabled, setWaitlistEnabled] = useState(false);

  const [state, action, pending] = useActionState(
    createAppointment,
    {} as AppointmentFormState,
  );

  useEffect(() => {
    if (state.ok && state.managePath) {
      router.push(state.managePath);
    }
  }, [state.ok, state.managePath, router]);

  const selectedStylist = stylists.find((s) => s.id === stylistId);
  const selectedService = services.find((s) => s.id === serviceId);

  function goNext(from: WizardStep) {
    if (from === "staff") setStep("service");
    else if (from === "service") setStep("datetime");
    else if (from === "datetime") setStep("client");
    else if (from === "client") setStep("repeat");
    else if (from === "repeat") setStep("confirm");
  }

  function goBack(from: WizardStep) {
    if (from === "service") setStep("staff");
    else if (from === "datetime") setStep("service");
    else if (from === "client") setStep("datetime");
    else if (from === "repeat") setStep("client");
    else if (from === "confirm") setStep("repeat");
  }

  return (
    <section className={card}>
      <h2 className={cardTitle}>Book appointment</h2>
      <p className={cardText}>Follow the steps below to schedule your visit.</p>

      <div className="mt-4">
        <BookingStepIndicator steps={STEPS} current={step} />
      </div>

      {step === "staff" ? (
        <div className="mt-4 space-y-3">
          <p className={labelUpper}>Choose a staff member</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {stylists.map((stylist) => (
              <li key={stylist.id}>
                <SelectionCard
                  title={stylist.name}
                  selected={stylistId === stylist.id}
                  disabled={preview}
                  onClick={() => setStylistId(stylist.id)}
                />
              </li>
            ))}
          </ul>
          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={preview || !stylistId}
              onClick={() => goNext("staff")}
              className={btn}
            >
              Next: Choose service
            </button>
          </div>
        </div>
      ) : null}

      {step === "service" ? (
        <div className="mt-4 space-y-3">
          <p className={labelUpper}>Choose a service</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            {services.map((service) => (
              <li key={service.id}>
                <SelectionCard
                  title={service.name}
                  subtitle={`${service.durationMinutes} min · ${formatPrice(service.priceCents)}`}
                  selected={serviceId === service.id}
                  disabled={preview}
                  onClick={() => setServiceId(service.id)}
                />
              </li>
            ))}
          </ul>
          <div className="flex justify-between gap-2 pt-2">
            <button type="button" disabled={preview} onClick={() => goBack("service")} className={btnSm}>
              Back
            </button>
            <button
              type="button"
              disabled={preview || !serviceId}
              onClick={() => goNext("service")}
              className={btn}
            >
              Next: Date & time
            </button>
          </div>
        </div>
      ) : null}

      {step === "datetime" ? (
        <div className="mt-4 space-y-4">
          <div className="rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900/50">
            <p className="text-zinc-600 dark:text-zinc-400">
              <span className="font-medium text-zinc-900 dark:text-zinc-50">
                {selectedStylist?.name}
              </span>
              {" · "}
              <span className="font-medium text-zinc-900 dark:text-zinc-50">
                {selectedService?.name}
              </span>
              {selectedService
                ? ` · ${selectedService.durationMinutes} min · ${formatPrice(selectedService.priceCents)}`
                : null}
            </p>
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
              if (isFlexible) setRecurrenceMode("none");
            }}
            onFlexibleBookingChange={setWaitlistEnabled}
            disabled={preview}
          />

          <div className="flex justify-between gap-2 pt-2">
            <button type="button" disabled={preview} onClick={() => goBack("datetime")} className={btnSm}>
              Back
            </button>
            <button
              type="button"
              disabled={preview || !time}
              onClick={() => goNext("datetime")}
              className={btn}
            >
              Next: Your details
            </button>
          </div>
        </div>
      ) : null}

      {step === "client" ? (
        <div className="mt-4 space-y-3">
          <label>
            <span className={labelUpper}>Your name</span>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
              autoComplete="name"
              disabled={preview}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Email</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              autoComplete="email"
              disabled={preview}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Phone</span>
            <input
              value={phone}
              onChange={(e) => {
                const next = e.target.value;
                setPhone(next);
                if (!next.trim()) setSmsConsent(false);
              }}
              type="tel"
              autoComplete="tel"
              disabled={preview}
              className={input}
            />
          </label>
          {phoneProvided ? (
            <SmsConsentField
              checked={smsConsent}
              onChange={setSmsConsent}
              disabled={preview}
              required
            />
          ) : null}
          <div className="flex justify-between gap-2 pt-2">
            <button type="button" disabled={preview} onClick={() => goBack("client")} className={btnSm}>
              Back
            </button>
            <button
              type="button"
              disabled={preview || !canContinueFromClient}
              onClick={() => goNext("client")}
              className={btn}
            >
              Next: Repeat
            </button>
          </div>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Enter at least one contact method: email or phone.
          </p>
        </div>
      ) : null}

      {step === "repeat" ? (
        <div className="mt-4">
          {selectedWaitlistSlot ? (
            <div className="space-y-4">
              <p className="text-sm text-zinc-600 dark:text-zinc-400">
                Waitlist slots can only be booked as one-time appointments.
              </p>
              <div className="flex justify-between gap-2 pt-2">
                <button type="button" disabled={preview} onClick={() => goBack("repeat")} className={btnSm}>
                  Back
                </button>
                <button type="button" disabled={preview} onClick={() => goNext("repeat")} className={btn}>
                  Next: Confirm
                </button>
              </div>
            </div>
          ) : (
            <BookingRepeatStep
              recurrenceMode={recurrenceMode}
              rangeMode={rangeMode}
              occurrenceCount={occurrenceCount}
              recurrenceEndDate={recurrenceEndDate}
              disabled={preview}
              onRecurrenceModeChange={setRecurrenceMode}
              onRangeModeChange={setRangeMode}
              onOccurrenceCountChange={setOccurrenceCount}
              onRecurrenceEndDateChange={setRecurrenceEndDate}
              onBack={() => goBack("repeat")}
              onNext={() => goNext("repeat")}
              nextLabel="Next: Confirm"
              canProceed={
                recurrenceMode === "none" ||
                rangeMode === "count" ||
                Boolean(recurrenceEndDate)
              }
            />
          )}
        </div>
      ) : null}

      {step === "confirm" ? (
        <form action={preview ? undefined : action} className="mt-4 space-y-4">
          <input type="hidden" name="shopSlug" value={shopSlug} />
          <input type="hidden" name="stylistId" value={stylistId} />
          <input type="hidden" name="serviceId" value={serviceId} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="time" value={time} />
          <input type="hidden" name="clientName" value={clientName} />
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="phone" value={phone} />
          <input type="hidden" name="smsConsentRequired" value="on" />
          {phoneProvided && smsConsent ? (
            <input type="hidden" name="smsConsent" value="on" />
          ) : null}
          <input type="hidden" name="isFlexible" value={waitlistEnabled ? "on" : ""} />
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

          <div className="rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900/50">
            <p className="font-medium text-zinc-900 dark:text-zinc-50">
              {clientName || "Your name"} · {selectedStylist?.name} · {selectedService?.name}
            </p>
            <p className="text-zinc-600 dark:text-zinc-400">
              {date} at {time}
              {recurrenceMode === "weekly" ? ` · Weekly for ${occurrenceCount} weeks` : ""}
            </p>
          </div>

          <label>
            <span className={labelUpper}>Notes (optional)</span>
            <textarea name="notes" rows={2} disabled={preview} className={input} />
          </label>

          {state.error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
          ) : null}
          {state.notice ? (
            <p className="text-sm text-green-700 dark:text-green-400">{state.notice}</p>
          ) : null}

          <div className="flex justify-between gap-2 pt-2">
            <button type="button" disabled={preview} onClick={() => goBack("confirm")} className={btnSm}>
              Back
            </button>
            <button type="submit" disabled={preview || pending || !time} className={btn}>
              {pending ? "Booking…" : "Confirm booking"}
            </button>
          </div>
        </form>
      ) : null}
    </section>
  );
}
