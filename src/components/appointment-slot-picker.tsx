"use client";

import { useEffect, useState, useTransition } from "react";
import { getAvailableAppointmentSlots } from "@/app/actions/availability";
import { btnSm, input, labelUpper } from "@/lib/ui-classes";

function formatSlotLabel(time: string) {
  const [h, m] = time.split(":").map(Number);
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, "0")} ${period}`;
}

export function AppointmentSlotPicker(props: {
  shopSlug: string;
  stylistId: string;
  serviceId: string;
  date: string;
  time: string;
  onDateChange: (date: string) => void;
  onTimeChange: (time: string) => void;
  disabled?: boolean;
  fixedDate?: boolean;
  excludeAppointmentId?: string;
  defaultFlexible?: boolean;
  onSelectedSlotFlexibleChange?: (isFlexible: boolean) => void;
  onFlexibleBookingChange?: (enabled: boolean) => void;
}) {
  const {
    shopSlug,
    stylistId,
    serviceId,
    date,
    time,
    onDateChange,
    onTimeChange,
    disabled = false,
    fixedDate = false,
    excludeAppointmentId,
    defaultFlexible = false,
    onSelectedSlotFlexibleChange,
    onFlexibleBookingChange,
  } = props;

  const [slots, setSlots] = useState<{ time: string; isFlexible: boolean }[]>([]);
  const [isFlexible, setIsFlexible] = useState(defaultFlexible);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    setIsFlexible(defaultFlexible);
  }, [defaultFlexible]);

  useEffect(() => {
    onFlexibleBookingChange?.(isFlexible);
  }, [isFlexible, onFlexibleBookingChange]);

  useEffect(() => {
    if (!stylistId || !serviceId || !date || disabled) {
      setSlots([]);
      return;
    }

    startTransition(async () => {
      const result = await getAvailableAppointmentSlots({
        shopSlug,
        stylistId,
        serviceId,
        dateYmd: date,
        excludeAppointmentId,
      });
      setSlots(result.slotOptions);
      setMessage(result.error ?? null);

      const nextSlotTimes = result.slotOptions.map((slot) => slot.time);
      if (nextSlotTimes.length > 0 && !nextSlotTimes.includes(time)) {
        onTimeChange(nextSlotTimes[0]);
      } else if (nextSlotTimes.length === 0) {
        onTimeChange("");
      }
    });
    // Re-fetch when booking context changes, not when the selected time changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopSlug, stylistId, serviceId, date, disabled, excludeAppointmentId]);

  const selectedSlot = slots.find((slot) => slot.time === time);
  const selectedIsFlexible = Boolean(selectedSlot?.isFlexible);

  useEffect(() => {
    onSelectedSlotFlexibleChange?.(selectedIsFlexible);
  }, [onSelectedSlotFlexibleChange, selectedIsFlexible]);

  return (
    <div className="space-y-3">
      <label>
        <span className={labelUpper}>Date</span>
        <input
          type="date"
          name="date"
          required
          value={date}
          onChange={(e) => onDateChange(e.target.value)}
          disabled={disabled || fixedDate}
          readOnly={fixedDate}
          className={input}
        />
      </label>

      <input type="hidden" name="time" value={time} />
      <input type="hidden" name="isFlexible" value={isFlexible ? "on" : ""} />

      <div>
        <span className={labelUpper}>Available times</span>
        {pending ? (
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">Loading times…</p>
        ) : message ? (
          <p className="mt-2 text-sm text-red-600 dark:text-red-400">{message}</p>
        ) : slots.length === 0 ? (
          <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
            No open times for this day. Try another date.
          </p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {slots.map((slot) => (
              <li key={slot.time}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onTimeChange(slot.time)}
                  className={`${btnSm} ${
                    time === slot.time && slot.isFlexible
                      ? "border-yellow-700 bg-yellow-700 text-white dark:border-yellow-300 dark:bg-yellow-300 dark:text-zinc-900"
                      : time === slot.time
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : slot.isFlexible
                        ? "border-yellow-700/80 bg-yellow-700/10 text-yellow-700 hover:bg-yellow-700/20 dark:border-yellow-300/80 dark:bg-yellow-300/15 dark:text-yellow-300 dark:hover:bg-yellow-300/25"
                      : ""
                  }`}
                >
                  {formatSlotLabel(slot.time)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      <label className="flex items-start gap-2 text-sm text-zinc-700 dark:text-zinc-300">
        <input
          type="checkbox"
          name="isFlexibleToggle"
          checked={isFlexible}
          onChange={(e) => setIsFlexible(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-400 dark:border-zinc-600 dark:bg-zinc-800 dark:text-zinc-100"
          disabled={disabled}
        />
        <span>Waitlist enabled - others can request to take this slot.</span>
      </label>
      {selectedIsFlexible ? (
        <p className="text-xs text-yellow-700 dark:text-yellow-300">
          This is a waitlist slot, you will be notified if availability opens up.
        </p>
      ) : null}
    </div>
  );
}
