"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  createAppointment,
  type AppointmentFormState,
} from "@/app/actions/appointments";
import { AppointmentSlotPicker } from "@/components/appointment-slot-picker";
import { btn, btnSm, card, cardText, cardTitle, input, labelUpper } from "@/lib/ui-classes";

type Stylist = { id: string; name: string };
type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
};

type WizardStep = "staff" | "service" | "datetime";

const STEPS: { id: WizardStep; label: string }[] = [
  { id: "staff", label: "Staff" },
  { id: "service", label: "Service" },
  { id: "datetime", label: "Date & time" },
];

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function StepIndicator(props: { current: WizardStep }) {
  const { current } = props;
  const currentIndex = STEPS.findIndex((s) => s.id === current);

  return (
    <ol className="flex items-center gap-2">
      {STEPS.map((step, index) => {
        const done = index < currentIndex;
        const active = step.id === current;
        return (
          <li key={step.id} className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : done
                      ? "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-100"
                      : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {index + 1}
              </span>
              <span
                className={`truncate text-xs font-medium sm:text-sm ${
                  active
                    ? "text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {step.label}
              </span>
            </div>
            {index < STEPS.length - 1 ? (
              <span className="hidden h-px min-w-4 flex-1 bg-zinc-200 sm:block dark:bg-zinc-700" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

function SelectionCard(props: {
  title: string;
  subtitle?: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const { title, subtitle, selected, disabled = false, onClick } = props;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full rounded-xl border px-4 py-3 text-left transition ${
        selected
          ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900 dark:border-zinc-100 dark:bg-zinc-800 dark:ring-zinc-100"
          : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
      } ${disabled ? "cursor-default opacity-70" : ""}`}
    >
      <p className="font-medium text-zinc-900 dark:text-zinc-50">{title}</p>
      {subtitle ? (
        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>
      ) : null}
    </button>
  );
}

export function ConsumerBookWizard(props: {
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
  const [step, setStep] = useState<WizardStep>("staff");
  const [stylistId, setStylistId] = useState(stylists[0]?.id ?? "");
  const [serviceId, setServiceId] = useState(services[0]?.id ?? "");
  const [date, setDate] = useState(defaultDateYmd);
  const [time, setTime] = useState("10:00");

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

  function goNext() {
    if (step === "staff") setStep("service");
    else if (step === "service") setStep("datetime");
  }

  function goBack() {
    if (step === "datetime") setStep("service");
    else if (step === "service") setStep("staff");
  }

  return (
    <section className={card}>
      <h2 className={cardTitle}>Book appointment</h2>
      <p className={cardText}>Follow the steps below to schedule your visit.</p>

      <div className="mt-4">
        <StepIndicator current={step} />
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
              onClick={goNext}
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
            <button type="button" disabled={preview} onClick={goBack} className={btnSm}>
              Back
            </button>
            <button
              type="button"
              disabled={preview || !serviceId}
              onClick={goNext}
              className={btn}
            >
              Next: Date & time
            </button>
          </div>
        </div>
      ) : null}

      {step === "datetime" ? (
        <form action={preview ? undefined : action} className="mt-4 space-y-4">
          <input type="hidden" name="shopSlug" value={shopSlug} />
          <input type="hidden" name="stylistId" value={stylistId} />
          <input type="hidden" name="serviceId" value={serviceId} />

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
            disabled={preview}
          />

          <p className={labelUpper}>Your details</p>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={labelUpper}>Your name</span>
              <input
                name="clientName"
                required
                autoComplete="name"
                disabled={preview}
                defaultValue={preview ? "Jane Doe" : (defaultClientName ?? "")}
                className={input}
              />
            </label>
            <label>
              <span className={labelUpper}>Phone (optional)</span>
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                disabled={preview}
                defaultValue={preview ? "(555) 555-5555" : undefined}
                className={input}
              />
            </label>
            <label className="sm:col-span-2">
              <span className={labelUpper}>Notes (optional)</span>
              <textarea name="notes" rows={2} disabled={preview} className={input} />
            </label>
          </div>

          {state.error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
          ) : null}

          <div className="flex justify-between gap-2 pt-2">
            <button type="button" disabled={preview} onClick={goBack} className={btnSm}>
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
