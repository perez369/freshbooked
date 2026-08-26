import { SignJWT, jwtVerify } from "jose";
import { createHash } from "crypto";
import { decryptSecret, encryptSecret } from "@/lib/crypto";
import { prisma } from "@/lib/prisma";

export const SQUARE_OAUTH_SCOPES = [
  "MERCHANT_PROFILE_READ",
  "PAYMENTS_WRITE",
  "PAYMENTS_WRITE_ADDITIONAL_RECIPIENTS",
  "CUSTOMERS_WRITE",
  "CUSTOMERS_READ",
  "ORDERS_WRITE",
].join(" ");

export type SquareEnv = "sandbox" | "production";

export function squareEnvironment(): SquareEnv {
  return process.env.SQUARE_ENVIRONMENT === "production" ? "production" : "sandbox";
}

export function squareApiBase(): string {
  return squareEnvironment() === "production"
    ? "https://connect.squareup.com"
    : "https://connect.squareupsandbox.com";
}

export function squareWebPaymentsScriptSrc(): string {
  return squareEnvironment() === "production"
    ? "https://web.squarecdn.com/v1/square.js"
    : "https://sandbox.web.squarecdn.com/v1/square.js";
}

export function isSquareConfigured(): boolean {
  return Boolean(
    process.env.SQUARE_APPLICATION_ID?.trim() && process.env.SQUARE_APPLICATION_SECRET?.trim(),
  );
}

export function squareApplicationId(): string {
  const id = process.env.SQUARE_APPLICATION_ID?.trim();
  if (!id) throw new Error("SQUARE_APPLICATION_ID is not set.");
  return id;
}

export function squareApplicationSecret(): string {
  const secret = process.env.SQUARE_APPLICATION_SECRET?.trim();
  if (!secret) throw new Error("SQUARE_APPLICATION_SECRET is not set.");
  return secret;
}

function oauthStateSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be set (min 16 characters).");
  }
  return new TextEncoder().encode(secret);
}

export function squareOAuthAuthorizeUrl(state: string, redirectUri: string): string {
  const params = new URLSearchParams({
    client_id: squareApplicationId(),
    scope: SQUARE_OAUTH_SCOPES,
    state,
    redirect_uri: redirectUri,
  });
  // Sandbox only supports the default session=true flow and requires the Sandbox
  // Seller Dashboard to be open in another tab. session=false causes a blank page.
  if (squareEnvironment() === "production") {
    params.set("session", "false");
  }
  return `${squareApiBase()}/oauth2/authorize?${params.toString()}`;
}

export function squareOAuthRedirectUri(): string {
  const explicit = process.env.SQUARE_OAUTH_REDIRECT_URL?.trim();
  if (explicit) return explicit;
  const hosts = (process.env.PLATFORM_HOSTS ?? "localhost:3000")
    .split(",")
    .map((h) => h.trim())
    .filter(Boolean);
  const host = hosts[0] || "localhost:3000";
  const proto = host.includes("localhost") || host.startsWith("127.") ? "http" : "https";
  return `${proto}://${host}/api/square/oauth/callback`;
}

export async function createSquareOAuthState(
  shopId: string,
  returnOrigin: string,
): Promise<string> {
  return new SignJWT({ shopId, returnOrigin, purpose: "square_oauth" })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30m")
    .sign(oauthStateSecret());
}

export async function verifySquareOAuthState(
  state: string,
): Promise<{ shopId: string; returnOrigin: string }> {
  const { payload } = await jwtVerify(state, oauthStateSecret());
  if (
    payload.purpose !== "square_oauth" ||
    typeof payload.shopId !== "string" ||
    typeof payload.returnOrigin !== "string"
  ) {
    throw new Error("Invalid OAuth state.");
  }
  return { shopId: payload.shopId, returnOrigin: payload.returnOrigin };
}

type SquareErrorBody = {
  errors?: { detail?: string; code?: string; category?: string }[];
};

export class SquareApiError extends Error {
  status: number;
  body: SquareErrorBody;

  constructor(status: number, body: SquareErrorBody) {
    const detail = body.errors?.[0]?.detail || `Square API error (${status})`;
    super(detail);
    this.status = status;
    this.body = body;
  }
}

/** Square Cards/Customers idempotency keys max out at 45 characters. */
function squareIdempotencyKey(seed: string): string {
  return createHash("sha256").update(seed).digest("hex").slice(0, 45);
}

export async function squareFetch<T>(
  path: string,
  options: {
    accessToken: string;
    method?: string;
    body?: unknown;
  },
): Promise<T> {
  const res = await fetch(`${squareApiBase()}${path}`, {
    method: options.method ?? (options.body ? "POST" : "GET"),
    headers: {
      Authorization: `Bearer ${options.accessToken}`,
      "Content-Type": "application/json",
      "Square-Version": "2025-01-23",
    },
    body: options.body ? JSON.stringify(options.body) : undefined,
  });
  const json = (await res.json().catch(() => ({}))) as T & SquareErrorBody;
  if (!res.ok) {
    throw new SquareApiError(res.status, json);
  }
  return json;
}

export type SquareTokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_at: string;
  merchant_id: string;
  token_type?: string;
};

export async function exchangeSquareOAuthCode(
  code: string,
  redirectUri: string,
): Promise<SquareTokenResponse> {
  const res = await fetch(`${squareApiBase()}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Square-Version": "2025-01-23" },
    body: JSON.stringify({
      client_id: squareApplicationId(),
      client_secret: squareApplicationSecret(),
      code,
      grant_type: "authorization_code",
      redirect_uri: redirectUri,
    }),
  });
  const json = (await res.json()) as SquareTokenResponse & SquareErrorBody;
  if (!res.ok) throw new SquareApiError(res.status, json);
  return json;
}

export async function refreshSquareAccessToken(refreshToken: string): Promise<SquareTokenResponse> {
  const res = await fetch(`${squareApiBase()}/oauth2/token`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "Square-Version": "2025-01-23" },
    body: JSON.stringify({
      client_id: squareApplicationId(),
      client_secret: squareApplicationSecret(),
      refresh_token: refreshToken,
      grant_type: "refresh_token",
    }),
  });
  const json = (await res.json()) as SquareTokenResponse & SquareErrorBody;
  if (!res.ok) throw new SquareApiError(res.status, json);
  return json;
}

export function isShopSquareConnected(shop: {
  squareAccessTokenEnc: string | null;
  squareLocationId: string | null;
}): boolean {
  return Boolean(shop.squareAccessTokenEnc && shop.squareLocationId);
}

export async function storeShopSquareTokens(
  shopId: string,
  tokens: SquareTokenResponse,
  locationId: string,
) {
  await prisma.shop.update({
    where: { id: shopId },
    data: {
      squareMerchantId: tokens.merchant_id,
      squareLocationId: locationId,
      squareAccessTokenEnc: encryptSecret(tokens.access_token),
      squareRefreshTokenEnc: encryptSecret(tokens.refresh_token),
      squareTokenExpiresAt: new Date(tokens.expires_at),
      squareConnectedAt: new Date(),
    },
  });
}

export async function clearShopSquareConnection(shopId: string) {
  await prisma.shop.update({
    where: { id: shopId },
    data: {
      squareMerchantId: null,
      squareLocationId: null,
      squareAccessTokenEnc: null,
      squareRefreshTokenEnc: null,
      squareTokenExpiresAt: null,
      squareConnectedAt: null,
    },
  });
}

/** Returns a valid access token for the shop, refreshing if near expiry. */
export async function getShopSquareAccessToken(shopId: string): Promise<{
  accessToken: string;
  locationId: string;
  merchantId: string | null;
}> {
  const shop = await prisma.shop.findUniqueOrThrow({
    where: { id: shopId },
    select: {
      squareAccessTokenEnc: true,
      squareRefreshTokenEnc: true,
      squareTokenExpiresAt: true,
      squareLocationId: true,
      squareMerchantId: true,
    },
  });

  if (!shop.squareAccessTokenEnc || !shop.squareLocationId) {
    throw new Error("SQUARE_NOT_CONNECTED");
  }

  const expiresAt = shop.squareTokenExpiresAt?.getTime() ?? 0;
  const needsRefresh = expiresAt - Date.now() < 24 * 60 * 60 * 1000;

  if (!needsRefresh || !shop.squareRefreshTokenEnc) {
    return {
      accessToken: decryptSecret(shop.squareAccessTokenEnc),
      locationId: shop.squareLocationId,
      merchantId: shop.squareMerchantId,
    };
  }

  const refreshed = await refreshSquareAccessToken(decryptSecret(shop.squareRefreshTokenEnc));
  await storeShopSquareTokens(shopId, refreshed, shop.squareLocationId);
  return {
    accessToken: refreshed.access_token,
    locationId: shop.squareLocationId,
    merchantId: refreshed.merchant_id,
  };
}

export async function listSquareLocations(accessToken: string): Promise<
  { id: string; name?: string; status?: string }[]
> {
  const data = await squareFetch<{ locations?: { id: string; name?: string; status?: string }[] }>(
    "/v2/locations",
    { accessToken },
  );
  return data.locations ?? [];
}

export function pickPrimaryLocation(
  locations: { id: string; name?: string; status?: string }[],
): string | null {
  const active = locations.filter((l) => !l.status || l.status === "ACTIVE");
  return (active[0] ?? locations[0])?.id ?? null;
}

export async function findOrCreateSquareCustomer(options: {
  accessToken: string;
  email: string;
  givenName?: string;
  referenceId: string;
}): Promise<string> {
  const search = await squareFetch<{
    customers?: { id: string }[];
  }>("/v2/customers/search", {
    accessToken: options.accessToken,
    body: {
      query: {
        filter: {
          email_address: { exact: options.email },
        },
      },
      limit: 1,
    },
  });

  const existing = search.customers?.[0]?.id;
  if (existing) return existing;

  const created = await squareFetch<{ customer?: { id: string } }>("/v2/customers", {
    accessToken: options.accessToken,
    body: {
      idempotency_key: squareIdempotencyKey(`cust:${options.referenceId}:${options.email}`),
      email_address: options.email,
      given_name: options.givenName || undefined,
      reference_id: options.referenceId.slice(0, 40),
    },
  });

  if (!created.customer?.id) throw new Error("Could not create Square customer.");
  return created.customer.id;
}

export async function createSquareCardOnFile(options: {
  accessToken: string;
  customerId: string;
  sourceId: string;
  idempotencyKey: string;
}): Promise<string> {
  const data = await squareFetch<{ card?: { id: string } }>("/v2/cards", {
    accessToken: options.accessToken,
    body: {
      idempotency_key: options.idempotencyKey,
      source_id: options.sourceId,
      card: {
        customer_id: options.customerId,
      },
    },
  });
  if (!data.card?.id) throw new Error("Could not save card on file.");
  return data.card.id;
}

export async function createSquarePayment(options: {
  accessToken: string;
  locationId: string;
  sourceId: string;
  customerId?: string;
  amountCents: number;
  appFeeCents: number;
  idempotencyKey: string;
  note?: string;
  referenceId?: string;
}): Promise<{ id: string; status: string }> {
  const body: Record<string, unknown> = {
    idempotency_key: options.idempotencyKey,
    source_id: options.sourceId,
    location_id: options.locationId,
    amount_money: {
      amount: options.amountCents,
      currency: "USD",
    },
    autocomplete: true,
    note: options.note,
    reference_id: options.referenceId?.slice(0, 40),
  };
  if (options.customerId) body.customer_id = options.customerId;
  if (options.appFeeCents > 0) {
    body.app_fee_money = {
      amount: options.appFeeCents,
      currency: "USD",
    };
  }

  const data = await squareFetch<{ payment?: { id: string; status: string } }>("/v2/payments", {
    accessToken: options.accessToken,
    body,
  });

  if (!data.payment?.id) throw new Error("Payment failed.");
  return { id: data.payment.id, status: data.payment.status };
}

export async function createSquareRefund(options: {
  accessToken: string;
  paymentId: string;
  amountCents: number;
  currency?: string;
  idempotencyKey: string;
  reason?: string;
}): Promise<{ id: string; status: string; amountCents: number }> {
  const data = await squareFetch<{
    refund?: {
      id: string;
      status: string;
      amount_money?: { amount: number; currency: string };
    };
  }>("/v2/refunds", {
    accessToken: options.accessToken,
    body: {
      idempotency_key: options.idempotencyKey,
      payment_id: options.paymentId,
      amount_money: {
        amount: options.amountCents,
        currency: options.currency ?? "USD",
      },
      reason: options.reason?.slice(0, 192) || undefined,
    },
  });

  if (!data.refund?.id) throw new Error("Refund failed.");
  return {
    id: data.refund.id,
    status: data.refund.status,
    amountCents: data.refund.amount_money?.amount ?? options.amountCents,
  };
}
