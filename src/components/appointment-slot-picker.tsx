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
  } = props;

  const [slots, setSlots] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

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
      setSlots(result.slots);
      setMessage(result.error ?? null);

      if (result.slots.length > 0 && !result.slots.includes(time)) {
        onTimeChange(result.slots[0]);
      } else if (result.slots.length === 0) {
        onTimeChange("");
      }
    });
    // Re-fetch when booking context changes, not when the selected time changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shopSlug, stylistId, serviceId, date, disabled, excludeAppointmentId]);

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
              <li key={slot}>
                <button
                  type="button"
                  disabled={disabled}
                  onClick={() => onTimeChange(slot)}
                  className={`${btnSm} ${
                    time === slot
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                      : ""
                  }`}
                >
                  {formatSlotLabel(slot)}
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
