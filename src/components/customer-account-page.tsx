"use client";

import { useActionState, useTransition } from "react";
import Link from "next/link";
import { signOutCustomer } from "@/app/actions/customer-auth";
import {
  cancelSubscription,
  regenerateCalendarFeedToken,
  subscribeToPlan,
  type SubscriptionFormState,
} from "@/app/actions/subscriptions";
import { PLAN_INTERVAL_LABELS, type PlanInterval } from "@/lib/merchant-types";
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
  plan: PlanOption;
} | null;

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function intervalLabel(interval: string) {
  return PLAN_INTERVAL_LABELS[interval as PlanInterval] ?? "per month";
}

export function CustomerAccountPage(props: {
  shopName: string;
  customerName: string;
  customerEmail: string;
  subscription: SubscriptionInfo;
  plans: PlanOption[];
  feedUrl: string | null;
  webcalUrl: string | null;
}) {
  const {
    shopName,
    customerName,
    customerEmail,
    subscription,
    plans,
    feedUrl,
    webcalUrl,
  } = props;

  const [subscribeState, subscribeAction, subscribePending] = useActionState(
    subscribeToPlan,
    {} as SubscriptionFormState,
  );
  const [cancelState, cancelAction, cancelPending] = useActionState(
    cancelSubscription,
    {} as SubscriptionFormState,
  );
  const [, startTransition] = useTransition();

  return (
    <main className={pageMain}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className={pageTitle}>Your membership</h1>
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

      {subscription ? (
        <section className={card}>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className={cardTitle}>Current plan</h2>
            <span className={badge}>{subscription.plan.name}</span>
          </div>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            {formatPrice(subscription.plan.priceCents)} {intervalLabel(subscription.plan.interval)}
          </p>
          {subscription.plan.description ? (
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              {subscription.plan.description}
            </p>
          ) : null}

          <div className="mt-6 border-t border-zinc-100 pt-4 dark:border-zinc-800">
            <h3 className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Calendar feed
            </h3>
            <p className={cardText}>
              Subscribe in Apple Calendar, Google Calendar, or Outlook. New events from{" "}
              {shopName} appear automatically.
            </p>
            {feedUrl ? (
              <div className="mt-3 space-y-2">
                <label>
                  <span className={labelUpper}>Feed URL</span>
                  <input readOnly value={feedUrl} className={input} onFocus={(e) => e.target.select()} />
                </label>
                <div className="flex flex-wrap gap-2">
                  {webcalUrl ? (
                    <a href={webcalUrl} className={btnSm}>
                      Open in calendar app
                    </a>
                  ) : null}
                  <a href={feedUrl} className={btnSm} download>
                    Download .ics
                  </a>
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
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400">
                  Resetting the link invalidates the old one — re-add the new URL in your calendar
                  app.
                </p>
              </div>
            ) : null}
          </div>

          <form action={cancelAction} className="mt-6 border-t border-zinc-100 pt-4 dark:border-zinc-800">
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
          </form>
        </section>
      ) : (
        <section className={card}>
          <h2 className={cardTitle}>No active plan</h2>
          <p className={cardText}>
            Choose a membership below to unlock content and get your personal calendar feed.
          </p>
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
              return (
                <li
                  key={plan.id}
                  className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
                >
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-50">{plan.name}</p>
                    {isCurrent ? <span className={badge}>Current</span> : null}
                  </div>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {formatPrice(plan.priceCents)} {intervalLabel(plan.interval)}
                  </p>
                  {plan.description ? (
                    <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{plan.description}</p>
                  ) : null}
                  {!isCurrent ? (
                    <form action={subscribeAction} className="mt-3">
                      <input type="hidden" name="planId" value={plan.id} />
                      <button type="submit" disabled={subscribePending} className={btn}>
                        {subscribePending
                          ? "Saving…"
                          : subscription
                            ? "Switch to this plan"
                            : "Subscribe"}
                      </button>
                    </form>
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

      <p className="text-center text-sm text-zinc-500 dark:text-zinc-400">
        <Link href="/" className="font-medium text-zinc-800 hover:underline dark:text-zinc-200">
          Back to {shopName}
        </Link>
      </p>
    </main>
  );
}
