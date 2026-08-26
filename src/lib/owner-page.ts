import { notFound, redirect } from "next/navigation";
import { getOwnerSession, requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import type { ShopFeatureKey } from "@/lib/shop-features";

export async function requireTenantAdminPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  try {
    const session = await requireOwnerSession(ctx.shop.id);
    return { ctx, session };
  } catch {
    redirect("/admin/login");
  }
}

/** Admin pages that require a specific shop feature flag. */
export async function requireShopFeaturePage(feature: ShopFeatureKey) {
  const result = await requireTenantAdminPage();
  if (!result.ctx.shop.features[feature]) notFound();
  return result;
}

/** @deprecated Prefer requireShopFeaturePage("scheduling") */
export async function requireSchedulingMerchantPage() {
  return requireShopFeaturePage("scheduling");
}

export async function requireTenantAdminLoginPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const session = await getOwnerSession();
  if (session?.shopId === ctx.shop.id) {
    redirect("/admin");
  }

  return ctx;
}
