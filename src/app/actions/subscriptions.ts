"use server";

import { revalidatePath } from "next/cache";
import {
  generateCalendarFeedToken,
  getActiveSubscription,
  requireCustomerSession,
} from "@/lib/customer-auth";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";
import { activatePaidSubscription } from "@/lib/square-billing";
import { addBillingPeriod } from "@/lib/square-billing-utils";
import { isShopSquareConnected } from "@/lib/square";

export type SubscriptionFormState = {
  error?: string;
  ok?: boolean;
};

async function getContentCreatorShop() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return null;
  if (!isContentCreatorMerchant(ctx.shop.merchantType)) return null;
  return ctx.shop;
}

/** Free ($0) plans only — paid plans use subscribeWithSquareCard. */
export async function subscribeToPlan(
  _prev: SubscriptionFormState,
  formData: FormData,
): Promise<SubscriptionFormState> {
  const shop = await getContentCreatorShop();
  if (!shop) return { error: "Not available." };

  let session;
  try {
    session = await requireCustomerSession(shop.id);
  } catch {
    return { error: "Sign in required to subscribe." };
  }

  const planId = String(formData.get("planId") ?? "").trim();
  if (!planId) return { error: "Select a plan." };

  const plan = await prisma.contentPlan.findFirst({
    where: { id: planId, shopId: shop.id, active: true },
  });
  if (!plan) return { error: "That plan is not available." };
  if (plan.priceCents > 0) {
    return { error: "This plan requires payment. Use the card form to subscribe." };
  }

  const existing = await prisma.contentSubscription.findUnique({
    where: { shopId_userId: { shopId: shop.id, userId: session.userId } },
  });

  const periodStart = new Date();
  const periodEnd = addBillingPeriod(periodStart, plan.interval);

  try {
    if (existing) {
      await prisma.contentSubscription.update({
        where: { id: existing.id },
        data: {
          planId: plan.id,
          status: "active",
          calendarFeedToken: existing.calendarFeedToken || generateCalendarFeedToken(),
          currentPeriodEnd: periodEnd,
          nextBillingAt: periodEnd,
          cancelAtPeriodEnd: false,
          billingRetryCount: 0,
          squareCardId: null,
          squareCustomerId: null,
        },
      });
    } else {
      await prisma.contentSubscription.create({
        data: {
          shopId: shop.id,
          userId: session.userId,
          planId: plan.id,
          status: "active",
          calendarFeedToken: generateCalendarFeedToken(),
          currentPeriodEnd: periodEnd,
          nextBillingAt: periodEnd,
          cancelAtPeriodEnd: false,
        },
      });
    }
    revalidatePath("/");
    revalidatePath("/account");
    return { ok: true };
  } catch {
    return { error: "Could not subscribe. Try again." };
  }
}

export async function subscribeWithSquareCard(input: {
  planId: string;
  sourceId: string;
}): Promise<SubscriptionFormState> {
  const shopRow = await getContentCreatorShop();
  if (!shopRow) return { error: "Not available." };

  let session;
  try {
    session = await requireCustomerSession(shopRow.id);
  } catch {
    return { error: "Sign in required to subscribe." };
  }

  const planId = input.planId?.trim();
  const sourceId = input.sourceId?.trim();
  if (!planId) return { error: "Select a plan." };
  if (!sourceId) return { error: "Card details are required." };

  const shop = await prisma.shop.findUnique({
    where: { id: shopRow.id },
    select: {
      id: true,
      name: true,
      platformFeeBps: true,
      squareAccessTokenEnc: true,
      squareLocationId: true,
    },
  });
  if (!shop) return { error: "Not available." };

  const plan = await prisma.contentPlan.findFirst({
    where: { id: planId, shopId: shop.id, active: true },
  });
  if (!plan) return { error: "That plan is not available." };

  if (plan.priceCents <= 0) {
    return subscribeToPlan({}, (() => {
      const fd = new FormData();
      fd.set("planId", plan.id);
      return fd;
    })());
  }

  if (!isShopSquareConnected(shop)) {
    return { error: "This shop is not set up to accept payments yet." };
  }

  const existing = await prisma.contentSubscription.findUnique({
    where: { shopId_userId: { shopId: shop.id, userId: session.userId } },
  });

  const result = await activatePaidSubscription({
    shopId: shop.id,
    userId: session.userId,
    userEmail: session.email,
    userName: session.name,
    planId: plan.id,
    planName: plan.name,
    priceCents: plan.priceCents,
    interval: plan.interval,
    platformFeeBps: shop.platformFeeBps,
    sourceId,
    existingCalendarFeedToken: existing?.calendarFeedToken,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath("/");
  revalidatePath("/account");
  return { ok: true };
}

export async function cancelSubscription(
  _prev: SubscriptionFormState,
  _formData: FormData,
): Promise<SubscriptionFormState> {
  const shop = await getContentCreatorShop();
  if (!shop) return { error: "Not available." };

  let session;
  try {
    session = await requireCustomerSession(shop.id);
  } catch {
    return { error: "Sign in required." };
  }

  const sub = await getActiveSubscription(shop.id, session.userId);
  if (!sub) return { error: "No active subscription." };

  try {
    const isPaid = Boolean(sub.squareCardId) && sub.plan.priceCents > 0;
    if (isPaid && sub.currentPeriodEnd && sub.currentPeriodEnd > new Date()) {
      await prisma.contentSubscription.update({
        where: { id: sub.id },
        data: { cancelAtPeriodEnd: true },
      });
    } else {
      await prisma.contentSubscription.update({
        where: { id: sub.id },
        data: {
          status: "canceled",
          cancelAtPeriodEnd: false,
          nextBillingAt: null,
        },
      });
    }
    revalidatePath("/");
    revalidatePath("/account");
    return { ok: true };
  } catch {
    return { error: "Could not cancel subscription." };
  }
}

export async function regenerateCalendarFeedToken(): Promise<SubscriptionFormState> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return { error: "Not available." };

  let session;
  try {
    session = await requireCustomerSession(ctx.shop.id);
  } catch {
    return { error: "Sign in required." };
  }

  try {
    if (isContentCreatorMerchant(ctx.shop.merchantType)) {
      const sub = await getActiveSubscription(ctx.shop.id, session.userId);
      if (sub) {
        await prisma.contentSubscription.update({
          where: { id: sub.id },
          data: { calendarFeedToken: generateCalendarFeedToken() },
        });
        revalidatePath("/account");
        return { ok: true };
      }
    }

    const membership = await prisma.shopCustomerMembership.findUnique({
      where: {
        shopId_userId: { shopId: ctx.shop.id, userId: session.userId },
      },
    });
    if (!membership) return { error: "Sign in again to get a calendar feed." };

    await prisma.shopCustomerMembership.update({
      where: { id: membership.id },
      data: { calendarFeedToken: generateCalendarFeedToken() },
    });
    revalidatePath("/account");
    return { ok: true };
  } catch {
    return { error: "Could not refresh calendar link." };
  }
}
