"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";
import { refundMembershipPayment } from "@/lib/square-billing";
import {
  clearShopSquareConnection,
  createSquareOAuthState,
  isSquareConfigured,
  squareOAuthAuthorizeUrl,
  squareOAuthRedirectUri,
} from "@/lib/square";

export type SquareConnectFormState = {
  error?: string;
  ok?: boolean;
};

export type RefundPaymentFormState = {
  error?: string;
  ok?: boolean;
  message?: string;
};

/** Parse a dollars string like "12.50" into integer cents. Empty → null (full remaining). */
function parseRefundAmountCents(raw: string): number | null | undefined {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (!/^\d+(\.\d{1,2})?$/.test(trimmed)) return undefined;
  const cents = Math.round(Number(trimmed) * 100);
  if (!Number.isFinite(cents) || cents <= 0) return undefined;
  return cents;
}

async function requireShopOwner() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return null;
  try {
    const session = await requireOwnerSession(ctx.shop.id);
    return { shop: ctx.shop, session };
  } catch {
    return null;
  }
}

export async function startSquareOAuth(): Promise<void> {
  const auth = await requireShopOwner();
  if (!auth) redirect("/admin/login");
  if (!isSquareConfigured()) {
    redirect("/admin/payments?error=not_configured");
  }

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const returnOrigin = `${proto}://${host}`;
  const redirectUri = squareOAuthRedirectUri();
  const state = await createSquareOAuthState(auth.shop.id, returnOrigin);
  redirect(squareOAuthAuthorizeUrl(state, redirectUri));
}

export async function disconnectSquare(
  _prev: SquareConnectFormState,
  _formData: FormData,
): Promise<SquareConnectFormState> {
  const auth = await requireShopOwner();
  if (!auth) return { error: "Sign in required." };

  try {
    await clearShopSquareConnection(auth.shop.id);
    revalidatePath("/admin/payments");
    return { ok: true };
  } catch {
    return { error: "Could not disconnect Square." };
  }
}

export async function getShopSquareConnectionStatus(shopId: string) {
  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      squareMerchantId: true,
      squareLocationId: true,
      squareConnectedAt: true,
      squareAccessTokenEnc: true,
      platformFeeBps: true,
    },
  });
  if (!shop) return null;
  return {
    connected: Boolean(shop.squareAccessTokenEnc && shop.squareLocationId),
    merchantId: shop.squareMerchantId,
    locationId: shop.squareLocationId,
    connectedAt: shop.squareConnectedAt?.toISOString() ?? null,
    platformFeeBps: shop.platformFeeBps,
    squareConfigured: isSquareConfigured(),
  };
}

export type ShopPaymentRow = {
  id: string;
  amountCents: number;
  refundedCents: number;
  status: string;
  currency: string;
  createdAt: string;
  memberName: string;
  memberEmail: string;
  planName: string | null;
};

export async function listShopPayments(shopId: string, take = 50): Promise<ShopPaymentRow[]> {
  const rows = await prisma.payment.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
    take,
    include: {
      user: { select: { name: true, email: true } },
      subscription: { include: { plan: { select: { name: true } } } },
    },
  });

  return rows.map((p) => ({
    id: p.id,
    amountCents: p.amountCents,
    refundedCents: p.refundedCents,
    status: p.status,
    currency: p.currency,
    createdAt: p.createdAt.toISOString(),
    memberName: p.user.name,
    memberEmail: p.user.email,
    planName: p.subscription?.plan.name ?? null,
  }));
}

export async function refundPayment(
  _prev: RefundPaymentFormState,
  formData: FormData,
): Promise<RefundPaymentFormState> {
  const auth = await requireShopOwner();
  if (!auth) return { error: "Sign in required." };

  const paymentId = String(formData.get("paymentId") ?? "").trim();
  if (!paymentId) return { error: "Missing payment." };

  const amountCents = parseRefundAmountCents(String(formData.get("amountDollars") ?? ""));
  if (amountCents === undefined) {
    return { error: "Enter a valid amount (e.g. 12.50), or leave blank for a full refund." };
  }

  const reason = String(formData.get("reason") ?? "").trim() || undefined;

  const result = await refundMembershipPayment({
    shopId: auth.shop.id,
    paymentId,
    amountCents,
    reason,
  });

  if (!result.ok) return { error: result.error };

  revalidatePath("/admin/payments");
  const dollars = (result.refundedCents / 100).toFixed(2);
  return {
    ok: true,
    message: `Refunded $${dollars}. Payment is now ${result.status.replaceAll("_", " ")}.`,
  };
}
