"use client";

import { useActionState } from "react";
import {
  saveShopTimezone,
  type DomainFormState,
} from "@/app/actions/domains";
import { COMMON_SHOP_TIMEZONES } from "@/lib/timezone";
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

export function AdminGeneralSettingsPage(props: { timezone: string }) {
  const { timezone } = props;
  const [tzState, tzAction, tzPending] = useActionState(
    saveShopTimezone,
    {} as DomainFormState,
  );

  const timezoneOptions =
    COMMON_SHOP_TIMEZONES.some((z) => z.value === timezone)
      ? COMMON_SHOP_TIMEZONES
      : [{ value: timezone, label: timezone }, ...COMMON_SHOP_TIMEZONES];

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>General settings</h1>
        <p className={pageSubtitle}>
          Core settings for how your business runs on FreshBooked.
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Business timezone</h2>
        <p className={cardText}>
          Appointment and event times are stored and shown in this timezone — including for
          customers booking online.
        </p>
        <form action={tzAction} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="min-w-[16rem] flex-1">
            <span className={labelUpper}>Timezone</span>
            <select name="timezone" required defaultValue={timezone} className={input}>
              {timezoneOptions.map((z) => (
                <option key={z.value} value={z.value}>
                  {z.label}
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={tzPending} className={btn}>
            {tzPending ? "Saving…" : "Save timezone"}
          </button>
        </form>
        {tzState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{tzState.error}</p>
        ) : null}
        {tzState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Timezone saved.</p>
        ) : null}
      </section>
    </main>
  );
}
