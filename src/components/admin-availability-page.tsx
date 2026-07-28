"use client";

import { useActionState } from "react";
import {
  saveShopAvailability,
  type AvailabilityFormState,
} from "@/app/actions/availability";
import { DAY_LABELS, minutesToTime } from "@/lib/availability";
import type { ShopHoursDay } from "@/lib/availability";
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

export function AdminAvailabilityPage(props: { hours: ShopHoursDay[] }) {
  const { hours } = props;
  const [state, action, pending] = useActionState(
    saveShopAvailability,
    {} as AvailabilityFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Availability</h1>
        <p className={pageSubtitle}>
          Set the hours customers can book (in your business timezone under Settings → General).
          Appointments outside these hours won&apos;t be offered.
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Weekly hours</h2>
        <p className={cardText}>
          Times are shown in 15-minute slots based on each service&apos;s duration.
        </p>

        <form action={action} className="mt-4 space-y-3">
          {hours.map((day) => (
            <div
              key={day.dayOfWeek}
              className="grid gap-3 rounded-xl border border-zinc-200 p-3 sm:grid-cols-[8rem_1fr_1fr_auto] sm:items-end dark:border-zinc-800"
            >
              <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                {DAY_LABELS[day.dayOfWeek]}
              </p>
              <label>
                <span className={labelUpper}>Open</span>
                <input
                  name={`start_${day.dayOfWeek}`}
                  type="time"
                  defaultValue={minutesToTime(day.startMinutes)}
                  className={input}
                  disabled={!day.enabled}
                />
              </label>
              <label>
                <span className={labelUpper}>Close</span>
                <input
                  name={`end_${day.dayOfWeek}`}
                  type="time"
                  defaultValue={minutesToTime(day.endMinutes)}
                  className={input}
                  disabled={!day.enabled}
                />
              </label>
              <label className="flex items-center gap-2 pb-2">
                <input
                  type="checkbox"
                  name={`enabled_${day.dayOfWeek}`}
                  defaultChecked={day.enabled}
                  className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
                />
                <span className="text-sm text-zinc-700 dark:text-zinc-300">Open</span>
              </label>
            </div>
          ))}

          {state.error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
          ) : null}
          {state.ok ? (
            <p className="text-sm text-green-700 dark:text-green-400">Availability saved.</p>
          ) : null}

          <button type="submit" disabled={pending} className={btn}>
            {pending ? "Saving…" : "Save availability"}
          </button>
        </form>
      </section>
    </main>
  );
}
