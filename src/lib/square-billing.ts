import { createHash, randomBytes } from "crypto";
import { prisma } from "@/lib/prisma";
import {
  addBillingPeriod,
  MAX_PLATFORM_FEE_BPS,
  platformFeeCents,
} from "@/lib/square-billing-utils";
import {
  createSquareCardOnFile,
  createSquarePayment,
  createSquareRefund,
  findOrCreateSquareCustomer,
  getShopSquareAccessToken,
  isShopSquareConnected,
  SquareApiError,
} from "@/lib/square";

export {
  addBillingPeriod,
  formatPlatformFeePercent,
  MAX_PLATFORM_FEE_BPS,
  parsePlatformFeePercentInput,
  platformFeeCents,
} from "@/lib/square-billing-utils";

export const MAX_BILLING_RETRIES = 3;

/** Square Cards/Payments idempotency keys max out at 45 characters. */
function squareIdempotencyKey(seed: string): string {
  return createHash("sha256").update(seed).digest("hex").slice(0, 45);
}

function generateCalendarFeedToken(): string {
  return randomBytes(24).toString("hex");
}

type ChargeResult =
  | { ok: true; paymentId: string; squarePaymentId: string }
  | { ok: false; error: string };

export async function chargeMembershipPeriod(options: {
  shopId: string;
  userId: string;
  subscriptionId: string;
  planId: string;
  amountCents: number;
  platformFeeBps: number;
  squareCustomerId: string;
  squareCardId: string;
  periodStart: Date;
  periodEnd: Date;
  idempotencyKey: string;
  note: string;
}): Promise<ChargeResult> {
  const appFeeCents = platformFeeCents(options.amountCents, options.platformFeeBps);

  const paymentRow = await prisma.payment.create({
    data: {
      shopId: options.shopId,
      userId: options.userId,
      subscriptionId: options.subscriptionId,
      amountCents: options.amountCents,
      appFeeCents,
      currency: "USD",
      status: "pending",
      billingPeriodStart: options.periodStart,
      billingPeriodEnd: options.periodEnd,
    },
  });

  try {
    const { accessToken, locationId } = await getShopSquareAccessToken(options.shopId);
    const payment = await createSquarePayment({
      accessToken,
      locationId,
      sourceId: options.squareCardId,
      customerId: options.squareCustomerId,
      amountCents: options.amountCents,
      appFeeCents,
      idempotencyKey: options.idempotencyKey,
      note: options.note,
      referenceId: paymentRow.id,
    });

    await prisma.payment.update({
      where: { id: paymentRow.id },
      data: {
        squarePaymentId: payment.id,
        status: payment.status === "COMPLETED" || payment.status === "APPROVED" ? "completed" : payment.status.toLowerCase(),
      },
    });

    return { ok: true, paymentId: paymentRow.id, squarePaymentId: payment.id };
  } catch (e) {
    const message =
      e instanceof SquareApiError
        ? e.message
        : e instanceof Error
          ? e.message
          : "Payment failed.";
    await prisma.payment.update({
      where: { id: paymentRow.id },
      data: { status: "failed" },
    });
    return { ok: false, error: message };
  }
}

export async function activatePaidSubscription(options: {
  shopId: string;
  userId: string;
  userEmail: string;
  userName: string;
  planId: string;
  planName: string;
  priceCents: number;
  interval: string;
  platformFeeBps: number;
  sourceId: string;
  existingCalendarFeedToken?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const shop = await prisma.shop.findUnique({
    where: { id: options.shopId },
    select: {
      squareAccessTokenEnc: true,
      squareLocationId: true,
      name: true,
    },
  });
  if (!shop || !isShopSquareConnected(shop)) {
    return { ok: false, error: "This shop is not set up to accept payments yet." };
  }

  let accessToken: string;
  try {
    ({ accessToken } = await getShopSquareAccessToken(options.shopId));
  } catch {
    return { ok: false, error: "Payments connection needs to be refreshed by the shop." };
  }

  const referenceId = `${options.shopId}:${options.userId}`.slice(0, 40);
  let squareCustomerId: string;
  let squareCardId: string;
  try {
    squareCustomerId = await findOrCreateSquareCustomer({
      accessToken,
      email: options.userEmail,
      givenName: options.userName,
      referenceId,
    });
    squareCardId = await createSquareCardOnFile({
      accessToken,
      customerId: squareCustomerId,
      sourceId: options.sourceId,
      idempotencyKey: squareIdempotencyKey(
        `card:${options.shopId}:${options.userId}:${options.sourceId}`,
      ),
    });
  } catch (e) {
    const message =
      e instanceof SquareApiError
        ? e.message
        : e instanceof Error
          ? e.message
          : "Could not save card.";
    return { ok: false, error: message };
  }

  const periodStart = new Date();
  const periodEnd = addBillingPeriod(periodStart, options.interval);

  const existing = await prisma.contentSubscription.findUnique({
    where: {
      shopId_userId: { shopId: options.shopId, userId: options.userId },
    },
  });

  const subscription =
    existing ??
    (await prisma.contentSubscription.create({
      data: {
        shopId: options.shopId,
        userId: options.userId,
        planId: options.planId,
        status: "pending",
        calendarFeedToken: options.existingCalendarFeedToken || generateCalendarFeedToken(),
      },
    }));

  if (existing) {
    await prisma.contentSubscription.update({
      where: { id: existing.id },
      data: {
        planId: options.planId,
        status: "pending",
        cancelAtPeriodEnd: false,
        billingRetryCount: 0,
      },
    });
  }

  const charge = await chargeMembershipPeriod({
    shopId: options.shopId,
    userId: options.userId,
    subscriptionId: subscription.id,
    planId: options.planId,
    amountCents: options.priceCents,
    platformFeeBps: options.platformFeeBps,
    squareCustomerId,
    squareCardId,
    periodStart,
    periodEnd,
    idempotencyKey: squareIdempotencyKey(
      `sub:${subscription.id}:${periodStart.toISOString()}`,
    ),
    note: `${shop.name} — ${options.planName}`,
  });

  if (!charge.ok) {
    if (!existing) {
      await prisma.contentSubscription.delete({ where: { id: subscription.id } }).catch(() => null);
    } else {
      await prisma.contentSubscription.update({
        where: { id: subscription.id },
        data: { status: existing.status },
      });
    }
    return { ok: false, error: charge.error };
  }

  await prisma.contentSubscription.update({
    where: { id: subscription.id },
    data: {
      planId: options.planId,
      status: "active",
      squareCustomerId,
      squareCardId,
      currentPeriodEnd: periodEnd,
      nextBillingAt: periodEnd,
      cancelAtPeriodEnd: false,
      billingRetryCount: 0,
      calendarFeedToken:
        existing?.calendarFeedToken && !existing.calendarFeedToken.startsWith("pending_")
          ? existing.calendarFeedToken
          : options.existingCalendarFeedToken || generateCalendarFeedToken(),
    },
  });

  return { ok: true };
}

const REFUNDABLE_STATUSES = new Set(["completed", "partially_refunded"]);

export function paymentRefundStatus(amountCents: number, refundedCents: number): string {
  if (refundedCents <= 0) return "completed";
  if (refundedCents >= amountCents) return "refunded";
  return "partially_refunded";
}

export async function refundMembershipPayment(options: {
  shopId: string;
  paymentId: string;
  /** Amount to refund this request; omit or null for remaining balance. */
  amountCents?: number | null;
  reason?: string;
}): Promise<
  | { ok: true; refundedCents: number; totalRefundedCents: number; status: string }
  | { ok: false; error: string }
> {
  const payment = await prisma.payment.findFirst({
    where: { id: options.paymentId, shopId: options.shopId },
  });
  if (!payment) return { ok: false, error: "Payment not found." };
  if (!payment.squarePaymentId) {
    return { ok: false, error: "This payment has no Square charge to refund." };
  }
  if (!REFUNDABLE_STATUSES.has(payment.status)) {
    return { ok: false, error: `Payment cannot be refunded (status: ${payment.status}).` };
  }

  const remainingCents = payment.amountCents - payment.refundedCents;
  if (remainingCents <= 0) {
    return { ok: false, error: "This payment is already fully refunded." };
  }

  const amountCents =
    options.amountCents == null || options.amountCents <= 0
      ? remainingCents
      : options.amountCents;
  if (!Number.isInteger(amountCents) || amountCents <= 0) {
    return { ok: false, error: "Enter a valid refund amount." };
  }
  if (amountCents > remainingCents) {
    return {
      ok: false,
      error: `Refund amount cannot exceed the remaining $${(remainingCents / 100).toFixed(2)}.`,
    };
  }

  try {
    const { accessToken } = await getShopSquareAccessToken(options.shopId);
    const refund = await createSquareRefund({
      accessToken,
      paymentId: payment.squarePaymentId,
      amountCents,
      currency: payment.currency,
      idempotencyKey: squareIdempotencyKey(
        `refund:${payment.id}:${payment.refundedCents}:${amountCents}`,
      ),
      reason: options.reason,
    });

    // PENDING refunds usually settle to COMPLETED; still record the amount we requested.
    const accepted =
      refund.status === "COMPLETED" ||
      refund.status === "PENDING" ||
      refund.status === "APPROVED";
    if (!accepted) {
      return { ok: false, error: `Square refund status: ${refund.status}` };
    }

    const totalRefundedCents = payment.refundedCents + amountCents;
    const status = paymentRefundStatus(payment.amountCents, totalRefundedCents);
    await prisma.payment.update({
      where: { id: payment.id },
      data: { refundedCents: totalRefundedCents, status },
    });

    return {
      ok: true,
      refundedCents: amountCents,
      totalRefundedCents,
      status,
    };
  } catch (e) {
    const message =
      e instanceof SquareApiError
        ? e.message
        : e instanceof Error
          ? e.message
          : "Refund failed.";
    if (message === "SQUARE_NOT_CONNECTED") {
      return { ok: false, error: "Connect Square before issuing refunds." };
    }
    return { ok: false, error: message };
  }
}

export async function processDueSubscriptionBilling(): Promise<{
  charged: number;
  failed: number;
  canceled: number;
}> {
  const now = new Date();
  let charged = 0;
  let failed = 0;
  let canceled = 0;

  const ending = await prisma.contentSubscription.findMany({
    where: {
      cancelAtPeriodEnd: true,
      status: { in: ["active", "past_due"] },
      currentPeriodEnd: { lte: now },
    },
    select: { id: true },
  });

  for (const row of ending) {
    await prisma.contentSubscription.update({
      where: { id: row.id },
      data: {
        status: "canceled",
        nextBillingAt: null,
        cancelAtPeriodEnd: false,
      },
    });
    canceled += 1;
  }

  const due = await prisma.contentSubscription.findMany({
    where: {
      status: { in: ["active", "past_due"] },
      cancelAtPeriodEnd: false,
      nextBillingAt: { lte: now },
      squareCardId: { not: null },
      squareCustomerId: { not: null },
    },
    include: {
      plan: { select: { id: true, name: true, priceCents: true, interval: true } },
      shop: {
        select: {
          id: true,
          name: true,
          platformFeeBps: true,
          squareAccessTokenEnc: true,
          squareLocationId: true,
        },
      },
    },
    take: 50,
  });

  for (const sub of due) {
    if (!sub.squareCardId || !sub.squareCustomerId) continue;
    if (!isShopSquareConnected(sub.shop)) {
      await prisma.contentSubscription.update({
        where: { id: sub.id },
        data: { status: "past_due" },
      });
      failed += 1;
      continue;
    }

    if (sub.plan.priceCents <= 0) {
      const periodStart = sub.nextBillingAt ?? now;
      const periodEnd = addBillingPeriod(periodStart, sub.plan.interval);
      await prisma.contentSubscription.update({
        where: { id: sub.id },
        data: {
          status: "active",
          currentPeriodEnd: periodEnd,
          nextBillingAt: periodEnd,
          billingRetryCount: 0,
        },
      });
      charged += 1;
      continue;
    }

    const periodStart = sub.nextBillingAt ?? now;
    const periodEnd = addBillingPeriod(periodStart, sub.plan.interval);
    const result = await chargeMembershipPeriod({
      shopId: sub.shopId,
      userId: sub.userId,
      subscriptionId: sub.id,
      planId: sub.planId,
      amountCents: sub.plan.priceCents,
      platformFeeBps: sub.shop.platformFeeBps,
      squareCustomerId: sub.squareCustomerId,
      squareCardId: sub.squareCardId,
      periodStart,
      periodEnd,
      idempotencyKey: squareIdempotencyKey(
        `renew:${sub.id}:${periodStart.toISOString()}`,
      ),
      note: `${sub.shop.name} — ${sub.plan.name}`,
    });

    if (result.ok) {
      await prisma.contentSubscription.update({
        where: { id: sub.id },
        data: {
          status: "active",
          currentPeriodEnd: periodEnd,
          nextBillingAt: periodEnd,
          billingRetryCount: 0,
        },
      });
      charged += 1;
    } else {
      const retries = sub.billingRetryCount + 1;
      await prisma.contentSubscription.update({
        where: { id: sub.id },
        data: {
          status: retries >= MAX_BILLING_RETRIES ? "canceled" : "past_due",
          billingRetryCount: retries,
          nextBillingAt:
            retries >= MAX_BILLING_RETRIES
              ? null
              : new Date(now.getTime() + 24 * 60 * 60 * 1000),
        },
      });
      if (retries >= MAX_BILLING_RETRIES) canceled += 1;
      else failed += 1;
    }
  }

  return { charged, failed, canceled };
}
