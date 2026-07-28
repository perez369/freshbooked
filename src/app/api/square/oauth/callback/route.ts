import { NextResponse } from "next/server";
import {
  exchangeSquareOAuthCode,
  listSquareLocations,
  pickPrimaryLocation,
  squareOAuthRedirectUri,
  storeShopSquareTokens,
  verifySquareOAuthState,
} from "@/lib/square";

function safeReturnOrigin(origin: string): string | null {
  try {
    const u = new URL(origin);
    if (u.protocol !== "http:" && u.protocol !== "https:") return null;
    return u.origin;
  } catch {
    return null;
  }
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const state = url.searchParams.get("state");
  const error = url.searchParams.get("error");
  const fallbackOrigin = url.origin;

  async function redirectToShop(returnOrigin: string | null, path: string) {
    const origin = (returnOrigin && safeReturnOrigin(returnOrigin)) || fallbackOrigin;
    return NextResponse.redirect(new URL(path, origin));
  }

  if (error) {
    return redirectToShop(null, `/admin/payments?error=${encodeURIComponent(error)}`);
  }

  if (!code || !state) {
    return redirectToShop(null, "/admin/payments?error=missing_code");
  }

  try {
    const { shopId, returnOrigin } = await verifySquareOAuthState(state);
    const redirectUri = squareOAuthRedirectUri();
    const tokens = await exchangeSquareOAuthCode(code, redirectUri);
    const locations = await listSquareLocations(tokens.access_token);
    const locationId = pickPrimaryLocation(locations);
    if (!locationId) {
      return redirectToShop(returnOrigin, "/admin/payments?error=no_location");
    }
    await storeShopSquareTokens(shopId, tokens, locationId);
    return redirectToShop(returnOrigin, "/admin/payments?connected=1");
  } catch {
    return redirectToShop(null, "/admin/payments?error=oauth_failed");
  }
}
