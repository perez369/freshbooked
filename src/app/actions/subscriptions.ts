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

  const existing = await prisma.contentSubscription.findUnique({
    where: { shopId_userId: { shopId: shop.id, userId: session.userId } },
  });

  try {
    if (existing) {
      await prisma.contentSubscription.update({
        where: { id: existing.id },
        data: {
          planId: plan.id,
          status: "active",
          calendarFeedToken: existing.calendarFeedToken || generateCalendarFeedToken(),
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
    await prisma.contentSubscription.update({
      where: { id: sub.id },
      data: { status: "canceled" },
    });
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
