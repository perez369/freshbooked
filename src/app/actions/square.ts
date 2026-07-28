"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";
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
