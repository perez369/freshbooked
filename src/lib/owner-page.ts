import { notFound, redirect } from "next/navigation";
import { isSchedulingMerchant } from "@/lib/merchant-types";
import { getOwnerSession, requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";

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

/** Admin pages for appointment-based merchants only. */
export async function requireSchedulingMerchantPage() {
  const result = await requireTenantAdminPage();
  if (!isSchedulingMerchant(result.ctx.shop.merchantType)) notFound();
  return result;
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
