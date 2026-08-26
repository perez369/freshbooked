"use client";

import { useActionState } from "react";
import {
  saveCancellationPolicy,
  saveShopTimezone,
  type DomainFormState,
} from "@/app/actions/domains";
import type { CancellationPolicy } from "@/lib/cancellation-policy";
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

const POLICY_OPTIONS: { value: CancellationPolicy; label: string; hint: string }[] = [
  {
    value: "allow",
    label: "Allow",
    hint: "Customers can cancel from their manage link without approval.",
  },
  {
    value: "disallow",
    label: "Don’t allow",
    hint: "Customers cannot cancel online. You can still delete appointments from the schedule.",
  },
  {
    value: "require_approval",
    label: "Require my approval",
    hint: "Customers request a cancel; you approve or deny in Schedule. You’ll get an email.",
  },
];

export function AdminGeneralSettingsPage(props: {
  timezone: string;
  cancellationPolicy: CancellationPolicy;
  cancellationMinHoursBefore: number;
}) {
  const { timezone, cancellationPolicy, cancellationMinHoursBefore } = props;
  const [tzState, tzAction, tzPending] = useActionState(
    saveShopTimezone,
    {} as DomainFormState,
  );
  const [cancelState, cancelAction, cancelPending] = useActionState(
    saveCancellationPolicy,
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

      <section className={card}>
        <h2 className={cardTitle}>Appointment cancellations</h2>
        <p className={cardText}>
          Control whether customers can cancel from their booking manage link, and how far in
          advance they must act.
        </p>
        <form action={cancelAction} className="mt-4 space-y-4">
          <fieldset className="space-y-3">
            <legend className={labelUpper}>Customer cancellation</legend>
            {POLICY_OPTIONS.map((opt) => (
              <label
                key={opt.value}
                className="flex cursor-pointer gap-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
              >
                <input
                  type="radio"
                  name="cancellationPolicy"
                  value={opt.value}
                  defaultChecked={cancellationPolicy === opt.value}
                  className="mt-1"
                />
                <span>
                  <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {opt.label}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                    {opt.hint}
                  </span>
                </span>
              </label>
            ))}
          </fieldset>
          <label className="block max-w-xs">
            <span className={labelUpper}>Minimum hours before appointment</span>
            <input
              type="number"
              name="cancellationMinHoursBefore"
              min={0}
              max={720}
              step={1}
              defaultValue={cancellationMinHoursBefore}
              className={input}
            />
            <span className="mt-1 block text-xs text-zinc-500 dark:text-zinc-400">
              0 means no cutoff. Example: 24 means they must cancel at least a day ahead.
            </span>
          </label>
          <button type="submit" disabled={cancelPending} className={btn}>
            {cancelPending ? "Saving…" : "Save cancellation settings"}
          </button>
        </form>
        {cancelState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{cancelState.error}</p>
        ) : null}
        {cancelState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">
            Cancellation settings saved.
          </p>
        ) : null}
      </section>
    </main>
  );
}
