"use client";

import Link from "next/link";
import { useActionState } from "react";
import { subscribeToPlan, type SubscriptionFormState } from "@/app/actions/subscriptions";
import { PLAN_INTERVAL_LABELS, type PlanInterval } from "@/lib/merchant-types";
import type { StorefrontMember } from "@/lib/storefront-preview-data";
import { btn, card, cardText, cardTitle } from "@/lib/ui-classes";

export type StorefrontPlan = {
  id: string;
  name: string;
  description: string | null;
  features: string | null;
  priceCents: number;
  interval: string;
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

function PlanSubscribeButton(props: {
  planId: string;
  isCurrent: boolean;
  member: StorefrontMember;
  preview?: boolean;
}) {
  const { planId, isCurrent, member, preview } = props;
  const [state, action, pending] = useActionState(
    subscribeToPlan,
    {} as SubscriptionFormState,
  );

  if (preview) {
    return (
      <button type="button" disabled className={`${btn} mt-4 w-full opacity-70`}>
        Subscribe
      </button>
    );
  }

  if (!member.signedIn) {
    return (
      <Link href={member.loginHref} className={`${btn} mt-4 block w-full text-center`}>
        Sign in to subscribe
      </Link>
    );
  }

  if (isCurrent) {
    return (
      <Link href={member.accountHref} className={`${btn} mt-4 block w-full text-center`}>
        Your plan · Manage
      </Link>
    );
  }

  return (
    <form action={action} className="mt-4">
      <input type="hidden" name="planId" value={planId} />
      <button type="submit" disabled={pending} className={`${btn} w-full`}>
        {pending ? "Subscribing…" : member.subscribedPlanId ? "Switch plan" : "Subscribe"}
      </button>
      {state.error ? (
        <p className="mt-2 text-sm text-red-600 dark:text-red-400">{state.error}</p>
      ) : null}
    </form>
  );
}

export function StorefrontPlansBlock(props: {
  plans: StorefrontPlan[];
  member: StorefrontMember;
  preview?: boolean;
}) {
  const { plans, member, preview = false } = props;

  if (plans.length === 0) {
    return (
      <section className={card}>
        <h2 className={cardTitle}>Membership</h2>
        <p className={cardText}>Subscription plans coming soon.</p>
      </section>
    );
  }

  return (
    <section>
      <h2 className="text-xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        Membership
      </h2>
      <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
        Choose a tier to support this creator and unlock content.
      </p>
      <ul className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {plans.map((plan) => {
          const featureLines = plan.features?.split("\n").filter(Boolean) ?? [];
          const isCurrent = member.subscribedPlanId === plan.id;
          return (
            <li
              key={plan.id}
              className="flex flex-col rounded-xl border border-zinc-200 bg-white p-5 dark:border-zinc-800 dark:bg-zinc-900"
            >
              <div className="flex items-center justify-between gap-2">
                <p className="font-semibold text-zinc-900 dark:text-zinc-50">{plan.name}</p>
                {isCurrent ? (
                  <span className="text-xs font-medium uppercase tracking-wide text-zinc-500">
                    Current
                  </span>
                ) : null}
              </div>
              <p className="mt-2 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {formatPrice(plan.priceCents)}
                <span className="text-sm font-normal text-zinc-500 dark:text-zinc-400">
                  {" "}
                  {intervalLabel(plan.interval)}
                </span>
              </p>
              {plan.description ? (
                <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">{plan.description}</p>
              ) : null}
              {featureLines.length > 0 ? (
                <ul className="mt-3 flex-1 space-y-1.5 text-sm text-zinc-700 dark:text-zinc-300">
                  {featureLines.map((line) => (
                    <li key={line} className="flex gap-2">
                      <span className="text-zinc-400" aria-hidden>
                        ✓
                      </span>
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <div className="flex-1" />
              )}
              <PlanSubscribeButton
                planId={plan.id}
                isCurrent={isCurrent}
                member={member}
                preview={preview}
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
