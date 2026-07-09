import { notFound, redirect } from "next/navigation";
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

export async function requireTenantAdminLoginPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const session = await getOwnerSession();
  if (session?.shopId === ctx.shop.id) {
    redirect("/admin");
  }

  return ctx;
}
