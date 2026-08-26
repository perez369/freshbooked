import { headers } from "next/headers";
import { isPlatformHost } from "@/lib/platform-host";
import type { MerchantType } from "@/lib/merchant-types";
import { getShopByHostname } from "@/lib/schedule-queries";
import {
  featuresFromShop,
  type ShopFeatures,
} from "@/lib/shop-features";
import { normalizeShopTimeZone } from "@/lib/timezone";

export type PlatformContext = { kind: "platform" };

export type TenantContext = {
  kind: "tenant";
  shop: {
    id: string;
    name: string;
    slug: string;
    tagline: string | null;
    merchantType: MerchantType;
    timezone: string;
    features: ShopFeatures;
  };
};

export type UnknownDomainContext = { kind: "unknown-domain"; host: string };

export type RequestContext =
  | PlatformContext
  | TenantContext
  | UnknownDomainContext;

export async function resolveRequestContext(): Promise<RequestContext> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";

  if (isPlatformHost(host)) {
    return { kind: "platform" };
  }

  const shop = await getShopByHostname(host);
  if (!shop) {
    return { kind: "unknown-domain", host };
  }

  return {
    kind: "tenant",
    shop: {
      id: shop.id,
      name: shop.name,
      slug: shop.slug,
      tagline: shop.tagline,
      merchantType: shop.merchantType,
      timezone: normalizeShopTimeZone(shop.timezone),
      features: featuresFromShop(shop),
    },
  };
}

export async function requireTenantContext(): Promise<TenantContext> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") {
    throw new Error("TENANT_REQUIRED");
  }
  return ctx;
}

export async function requirePlatformContext(): Promise<PlatformContext> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "platform") {
    throw new Error("PLATFORM_REQUIRED");
  }
  return ctx;
}
