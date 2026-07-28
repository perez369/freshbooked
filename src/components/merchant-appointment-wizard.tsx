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
import { type WeeklyRecurrenceRangeMode } from "@/lib/appointment-recurrence";
import { btn, btnSm, cardTitle, input, labelUpper } from "@/lib/ui-classes";

type Stylist = { id: string; name: string };
type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
};

type WizardStep = "staff" | "service" | "datetime" | "client" | "repeat" | "notes";

const STEPS: { id: WizardStep; label: string }[] = [
  { id: "staff", label: "Staff" },
  { id: "service", label: "Service" },
  { id: "datetime", label: "Date & time" },
  { id: "client", label: "Client" },
  { id: "repeat", label: "Repeat" },
  { id: "notes", label: "Book" },
];

export function MerchantAppointmentWizard(props: {
  shopSlug: string;
  stylists: Stylist[];
  services: Service[];
  defaultDateYmd: string;
}) {
  const { shopSlug, stylists, services, defaultDateYmd } = props;
  const router = useRouter();
  const [step, setStep] = useState<WizardStep>("staff");
  const [stylistId, setStylistId] = useState(stylists[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(defaultDateYmd);
  const [time, setTime] = useState("");
  const [clientName, setClientName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [recurrenceMode, setRecurrenceMode] = useState<RecurrenceMode>("none");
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
    setDate(defaultDateYmd);
  }, [defaultDateYmd]);

  useEffect(() => {
    if (state.ok) {
      router.refresh();
      setStep("staff");
      setClientName("");
      setEmail("");
      setPhone("");
      setTime("");
      setRecurrenceMode("none");
      setRangeMode("count");
      setOccurrenceCount(4);
      setRecurrenceEndDate("");
    }
  }, [state.ok, router]);

  const selectedStylist = stylists.find((s) => s.id === stylistId);
  const selectedService = services.find((s) => s.id === serviceId);

  function goNext(from: WizardStep) {
    if (from === "staff") setStep("service");
    else if (from === "service") setStep("datetime");
    else if (from === "datetime") setStep("client");
    else if (from === "client") setStep("repeat");
    else if (from === "repeat") setStep("notes");
  }

  function goBack(from: WizardStep) {
    if (from === "service") setStep("staff");
    else if (from === "datetime") setStep("service");
    else if (from === "client") setStep("datetime");
    else if (from === "repeat") setStep("client");
    else if (from === "notes") setStep("repeat");
  }

  if (stylists.length === 0 || services.length === 0) {
    return (
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        Add staff and services before booking walk-ins.
      </p>
    );
  }

  return (
    <div>
      <h2 className={cardTitle}>New appointment</h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Step-by-step booking for walk-ins and phone requests.
      </p>

      <div className="mt-4">
        <BookingStepIndicator steps={STEPS} current={step} />
      </div>

      {step === "staff" ? (
        <div className="mt-4 space-y-3">
          <p className={labelUpper}>Choose staff</p>
          <ul className="grid gap-2">
            {stylists.map((stylist) => (
              <li key={stylist.id}>
                <SelectionCard
                  title={stylist.name}
                  selected={stylistId === stylist.id}
                  onClick={() => setStylistId(stylist.id)}
                />
              </li>
            ))}
          </ul>
          <div className="flex justify-end pt-2">
            <button type="button" disabled={!stylistId} onClick={() => goNext("staff")} className={btnSm}>
              Next
            </button>
          </div>
        </div>
      ) : null}

      {step === "service" ? (
        <div className="mt-4 space-y-3">
          <p className={labelUpper}>Choose service</p>
          <ul className="grid gap-2">
            {services.map((service) => (
              <li key={service.id}>
                <SelectionCard
                  title={service.name}
                  subtitle={`${service.durationMinutes} min · ${formatPrice(service.priceCents)}`}
                  selected={serviceId === service.id}
                  onClick={() => setServiceId(service.id)}
                />
              </li>
            ))}
          </ul>
          <div className="flex justify-between gap-2 pt-2">
            <button type="button" onClick={() => goBack("service")} className={btnSm}>
              Back
            </button>
            <button type="button" disabled={!serviceId} onClick={() => goNext("service")} className={btnSm}>
              Next
            </button>
          </div>
        </div>
      ) : null}

      {step === "datetime" ? (
        <div className="mt-4 space-y-3">
          <div className="rounded-xl border border-zinc-100 bg-zinc-50 px-3 py-2 text-sm dark:border-zinc-800 dark:bg-zinc-900/50">
            <p className="text-zinc-600 dark:text-zinc-400">
              <span className="font-medium text-zinc-900 dark:text-zinc-50">
                {selectedStylist?.name}
              </span>
              {" · "}
              <span className="font-medium text-zinc-900 dark:text-zinc-50">
                {selectedService?.name}
              </span>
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
          />
          <div className="flex justify-between gap-2 pt-2">
            <button type="button" onClick={() => goBack("datetime")} className={btnSm}>
              Back
            </button>
            <button type="button" disabled={!time} onClick={() => goNext("datetime")} className={btnSm}>
              Next
            </button>
          </div>
        </div>
      ) : null}

      {step === "client" ? (
        <div className="mt-4 space-y-3">
          <label>
            <span className={labelUpper}>Client name</span>
            <input
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              required
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Email</span>
            <input
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              type="email"
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Phone</span>
            <input
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              type="tel"
              className={input}
            />
          </label>
          <div className="flex justify-between gap-2 pt-2">
            <button type="button" onClick={() => goBack("client")} className={btnSm}>
              Back
            </button>
            <button
              type="button"
              disabled={!clientName.trim() || (!email.trim() && !phone.trim())}
              onClick={() => goNext("client")}
              className={btnSm}
            >
              Next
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
                <button type="button" onClick={() => goBack("repeat")} className={btnSm}>
                  Back
                </button>
                <button type="button" onClick={() => goNext("repeat")} className={btnSm}>
                  Next
                </button>
              </div>
            </div>
          ) : (
            <BookingRepeatStep
              recurrenceMode={recurrenceMode}
              rangeMode={rangeMode}
              occurrenceCount={occurrenceCount}
              recurrenceEndDate={recurrenceEndDate}
              onRecurrenceModeChange={setRecurrenceMode}
              onRangeModeChange={setRangeMode}
              onOccurrenceCountChange={setOccurrenceCount}
              onRecurrenceEndDateChange={setRecurrenceEndDate}
              onBack={() => goBack("repeat")}
              onNext={() => goNext("repeat")}
              canProceed={
                recurrenceMode === "none" ||
                rangeMode === "count" ||
                Boolean(recurrenceEndDate)
              }
            />
          )}
        </div>
      ) : null}

      {step === "notes" ? (
        <form action={action} className="mt-4 space-y-3">
          <input type="hidden" name="shopSlug" value={shopSlug} />
          <input type="hidden" name="stylistId" value={stylistId} />
          <input type="hidden" name="serviceId" value={serviceId} />
          <input type="hidden" name="date" value={date} />
          <input type="hidden" name="time" value={time} />
          <input type="hidden" name="clientName" value={clientName} />
          <input type="hidden" name="email" value={email} />
          <input type="hidden" name="phone" value={phone} />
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
            <p className="font-medium text-zinc-900 dark:text-zinc-50">{clientName}</p>
            <p className="text-zinc-600 dark:text-zinc-400">
              {selectedStylist?.name} · {selectedService?.name} · {date} at {time}
              {recurrenceMode === "weekly" ? ` · Weekly × ${occurrenceCount}` : ""}
            </p>
          </div>

          <label>
            <span className={labelUpper}>Notes (optional)</span>
            <textarea name="notes" rows={2} className={input} />
          </label>

          {state.error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
          ) : null}
          {state.notice ? (
            <p className="text-sm text-green-700 dark:text-green-400">{state.notice}</p>
          ) : null}

          <div className="flex justify-between gap-2 pt-2">
            <button type="button" onClick={() => goBack("notes")} className={btnSm}>
              Back
            </button>
            <button type="submit" disabled={pending} className={btnSm}>
              {pending ? "Booking…" : "Book appointment"}
            </button>
          </div>
        </form>
      ) : null}
    </div>
  );
}
