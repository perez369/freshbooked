"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import {
  signOutCustomer,
  updateCustomerProfile,
  type CustomerProfileFormState,
} from "@/app/actions/customer-auth";
import {
  cancelSubscription,
  regenerateCalendarFeedToken,
  subscribeToPlan,
  type SubscriptionFormState,
} from "@/app/actions/subscriptions";
import { PLAN_INTERVAL_LABELS, type PlanInterval } from "@/lib/merchant-types";
import { CalendarSubscribeButtons } from "@/components/calendar-subscribe-buttons";
import { PlanSubscribeCheckout } from "@/components/plan-subscribe-checkout";
import {
  badge,
  btn,
  btnSm,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type PlanOption = {
  id: string;
  name: string;
  description: string | null;
  features: string | null;
  priceCents: number;
  interval: string;
};

type SubscriptionInfo = {
  id: string;
  calendarFeedToken: string;
  status: string;
  cancelAtPeriodEnd: boolean;
  currentPeriodEnd: string | null;
  plan: PlanOption;
} | null;

type PaymentsConfig = {
  connected: boolean;
  applicationId: string | null;
  locationId: string | null;
  scriptSrc: string;
} | null;

type AppointmentRow = {
  id: string;
  startAt: string;
  serviceName: string;
  stylistName: string;
  durationMinutes: number;
  priceCents: number;
  manageToken: string;
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function intervalLabel(interval: string) {
  return PLAN_INTERVAL_LABELS[interval as PlanInterval] ?? "per month";
}

function formatWhen(iso: string, timeZone: string) {
  return new Date(iso).toLocaleString("en-US", {
    timeZone,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function CalendarFeedSection(props: {
  shopName: string;
  feedUrl: string | null;
  webcalUrl: string | null;
  feedKind: "appointments" | "events";
  calendarName: string;
}) {
  const { shopName, feedUrl, webcalUrl, calendarName } = props;
  const [, startTransition] = useTransition();

  return (
    <div className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800">
      <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">Calendar feed</h3>
      <p className={`${cardText} mt-1.5`}>
        Subscribe in Apple Calendar, Google Calendar, or Outlook. New appointments and events from{" "}
        {shopName} appear automatically.
      </p>
      {feedUrl && webcalUrl ? (
        <div className="mt-5 space-y-5">
          <CalendarSubscribeButtons
            feedUrl={feedUrl}
            webcalUrl={webcalUrl}
            calendarName={calendarName}
          />
          <label className="block">
            <span className={labelUpper}>Feed URL</span>
            <input
              readOnly
              value={feedUrl}
              className={input}
              onFocus={(e) => e.target.select()}
            />
          </label>
          <div className="space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <button
              type="button"
              className={btnSm}
              onClick={() =>
                startTransition(async () => {
                  await regenerateCalendarFeedToken();
                })
              }
            >
              Reset feed link
            </button>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Resetting the link invalidates the old one — re-add the new URL in your calendar app.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

export function CustomerAccountPage(props: {
  showScheduling: boolean;
  showMemberships: boolean;
  shopName: string;
  timeZone: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string | null;
  subscription: SubscriptionInfo;
  plans: PlanOption[];
  appointments: AppointmentRow[];
  feedUrl: string | null;
  webcalUrl: string | null;
  feedKind: "appointments" | "events";
  payments: PaymentsConfig;
}) {
  const {
    showScheduling,
    showMemberships,
    shopName,
    timeZone,
    customerName,
    customerEmail,
    customerPhone,
    subscription,
    plans,
    appointments,
    feedUrl,
    webcalUrl,
    feedKind,
    payments,
  } = props;

  const [subscribeState, subscribeAction, subscribePending] = useActionState(
    subscribeToPlan,
    {} as SubscriptionFormState,
  );
  const [cancelState, cancelAction, cancelPending] = useActionState(
    cancelSubscription,
    {} as SubscriptionFormState,
  );
  const [profileState, profileAction, profilePending] = useActionState(
    updateCustomerProfile,
    {} as CustomerProfileFormState,
  );

  return (
    <main className={pageMain}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={pageTitle}>Your account</h1>
          <p className={pageSubtitle}>
            {customerName} · {customerEmail} at {shopName}
          </p>
        </div>
        <form action={signOutCustomer}>
          <button type="submit" className={btnSm}>
            Sign out
          </button>
        </form>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Profile</h2>
        <p className={cardText}>
          This name is used on your bookings and membership at {shopName}.
        </p>
        <form action={profileAction} className="mt-4 flex max-w-md flex-col gap-4">
          <label className="block">
            <span className={labelUpper}>Your name</span>
            <input
              name="name"
              required
              defaultValue={customerName}
              autoComplete="name"
              className={input}
              placeholder="Alex"
            />
          </label>
          <label className="block">
            <span className={labelUpper}>Email</span>
            <input
              type="email"
              value={customerEmail}
              readOnly
              className={`${input} opacity-80`}
            />
          </label>
          <label className="block">
            <span className={labelUpper}>Phone</span>
            <input
              name="phone"
              type="tel"
              defaultValue={customerPhone ?? ""}
              autoComplete="tel"
              className={input}
              placeholder="(555) 555-5555"
            />
          </label>
          {profileState.error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{profileState.error}</p>
          ) : null}
          {profileState.ok ? (
            <p className="text-sm text-green-700 dark:text-green-400">Profile saved.</p>
          ) : null}
          <button type="submit" disabled={profilePending} className={btn}>
            {profilePending ? "Saving…" : "Save profile"}
          </button>
        </form>
      </section>

      {showScheduling ? (
        <section className={card}>
          <h2 className={cardTitle}>Your appointments</h2>
          {appointments.length === 0 ? (
            <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
              No appointments yet. Book from the homepage while signed in — they&apos;ll show up
              here and in your calendar feed.
            </p>
          ) : (
            <ul className="mt-3 divide-y divide-zinc-100 dark:divide-zinc-800">
              {appointments.map((apt) => (
                <li key={apt.id} className="flex flex-wrap items-center justify-between gap-2 py-3">
                  <div>
                    <p className="font-medium text-zinc-900 dark:text-zinc-50">
                      {apt.serviceName} with {apt.stylistName}
                    </p>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      {formatWhen(apt.startAt, timeZone)} · {apt.durationMinutes} min ·{" "}
                      {formatPrice(apt.priceCents)}
                    </p>
                  </div>
                  <Link href={`/manage/${apt.manageToken}`} className={btnSm}>
                    Manage
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {!showMemberships ? (
            <CalendarFeedSection
              shopName={shopName}
              feedUrl={feedUrl}
              webcalUrl={webcalUrl}
              feedKind="appointments"
              calendarName={shopName}
            />
          ) : null}
        </section>
      ) : null}

      {showMemberships ? (
        <>
          {subscription ? (
            <section className={card}>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={cardTitle}>Current plan</h2>
                <span className={badge}>{subscription.plan.name}</span>
                {subscription.status === "past_due" ? (
                  <span className={badge}>Past due</span>
                ) : null}
                {subscription.cancelAtPeriodEnd ? (
                  <span className={badge}>Cancels at period end</span>
                ) : null}
              </div>
              <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                {formatPrice(subscription.plan.priceCents)}{" "}
                {intervalLabel(subscription.plan.interval)}
              </p>
              {subscription.currentPeriodEnd ? (
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {subscription.cancelAtPeriodEnd ? "Access until" : "Renews"}{" "}
                  {new Date(subscription.currentPeriodEnd).toLocaleDateString("en-US", {
                    timeZone,
                    month: "short",
                    day: "numeric",
                    year: "numeric",
                  })}
                </p>
              ) : null}
              {subscription.plan.description ? (
                <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                  {subscription.plan.description}
                </p>
              ) : null}

              <CalendarFeedSection
                shopName={shopName}
                feedUrl={feedUrl}
                webcalUrl={webcalUrl}
                feedKind={feedKind}
                calendarName={shopName}
              />

              {!subscription.cancelAtPeriodEnd ? (
                <form
                  action={cancelAction}
                  className="mt-6 border-t border-zinc-100 pt-5 dark:border-zinc-800"
                >
                  <button
                    type="submit"
                    disabled={cancelPending}
                    className="text-sm text-red-600 hover:underline dark:text-red-400"
                  >
                    {cancelPending ? "Canceling…" : "Cancel membership"}
                  </button>
                  {cancelState.error ? (
                    <p className="mt-2 text-sm text-red-600 dark:text-red-400">{cancelState.error}</p>
                  ) : null}
                  {cancelState.ok ? (
                    <p className="mt-2 text-sm text-green-700 dark:text-green-400">
                      Cancellation scheduled.
                    </p>
                  ) : null}
                </form>
              ) : null}
            </section>
          ) : (
            <section className={card}>
              <h2 className={cardTitle}>No active plan</h2>
              <p className={cardText}>
                Choose a membership below to unlock content and get your personal calendar feed.
              </p>
              <CalendarFeedSection
                shopName={shopName}
                feedUrl={feedUrl}
                webcalUrl={webcalUrl}
                feedKind={feedKind}
                calendarName={shopName}
              />
            </section>
          )}

          <section>
            <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
              {subscription ? "Change plan" : "Choose a plan"}
            </h2>
            {plans.length === 0 ? (
              <p className="text-sm text-zinc-500 dark:text-zinc-400">No plans available yet.</p>
            ) : (
              <ul className="grid gap-3 sm:grid-cols-2">
                {plans.map((plan) => {
                  const isCurrent = subscription?.plan.id === plan.id;
                  const priceLabel = `${formatPrice(plan.priceCents)} ${intervalLabel(plan.interval)}`;
                  const paid = plan.priceCents > 0;
                  return (
                    <li
                      key={plan.id}
                      className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <p className="font-semibold text-zinc-900 dark:text-zinc-50">{plan.name}</p>
                        {isCurrent ? <span className={badge}>Current</span> : null}
                      </div>
                      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{priceLabel}</p>
                      {plan.description ? (
                        <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
                          {plan.description}
                        </p>
                      ) : null}
                      {!isCurrent ? (
                        paid ? (
                          payments?.connected &&
                          payments.applicationId &&
                          payments.locationId ? (
                            <PlanSubscribeCheckout
                              planId={plan.id}
                              planName={plan.name}
                              priceLabel={priceLabel}
                              applicationId={payments.applicationId}
                              locationId={payments.locationId}
                              scriptSrc={payments.scriptSrc}
                              buttonLabel={
                                subscription ? "Switch to this plan" : "Subscribe"
                              }
                            />
                          ) : (
                            <p className="mt-4 text-sm text-amber-700 dark:text-amber-400">
                              Payments are not set up for this shop yet. Check back soon.
                            </p>
                          )
                        ) : (
                          <form action={subscribeAction} className="mt-4">
                            <input type="hidden" name="planId" value={plan.id} />
                            <button type="submit" disabled={subscribePending} className={btn}>
                              {subscribePending
                                ? "Saving…"
                                : subscription
                                  ? "Switch to this plan"
                                  : "Subscribe"}
                            </button>
                          </form>
                        )
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            )}
            {subscribeState.error ? (
              <p className="mt-3 text-sm text-red-600 dark:text-red-400">{subscribeState.error}</p>
            ) : null}
            {subscribeState.ok ? (
              <p className="mt-3 text-sm text-green-700 dark:text-green-400">Membership updated.</p>
            ) : null}
          </section>
        </>
      ) : null}

      <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="font-medium text-zinc-800 hover:underline dark:text-zinc-200">
          Back to {shopName}
        </Link>
      </p>
    </main>
  );
}
