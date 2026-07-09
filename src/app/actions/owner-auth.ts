"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  createOwnerSession,
  clearOwnerSession,
  isShopOwnerEmail,
} from "@/lib/owner-auth";
import {
  generateLoginCode,
  normalizeEmail,
  sendLoginCodeEmail,
  storeLoginCode,
  verifyLoginCode,
} from "@/lib/platform-auth";
import { requireTenantContext } from "@/lib/request-context";
import { prisma } from "@/lib/prisma";

export type OwnerAuthFormState = {
  error?: string;
  ok?: boolean;
  step?: "code";
  email?: string;
};

function revalidateAdminPaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/login");
}

export async function requestOwnerLoginCode(
  _prev: OwnerAuthFormState,
  formData: FormData,
): Promise<OwnerAuthFormState> {
  const ctx = await requireTenantContext();
  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };

  const allowed = await isShopOwnerEmail(ctx.shop.id, email);
  if (!allowed) {
    return { error: "This email is not registered as the owner for this shop." };
  }

  const code = generateLoginCode();
  await storeLoginCode(email, code);

  try {
    await sendLoginCodeEmail(email, code, { shopName: ctx.shop.name });
  } catch (err) {
    console.error("[FreshBooked owner login] Email send failed:", err);
    if (process.env.NODE_ENV === "development") {
      return { ok: true, step: "code", email: normalizeEmail(email) };
    }
    const hint =
      err instanceof Error && err.message.includes("MailerSend")
        ? " Check that your MailerSend domain and from address are verified."
        : "";
    return {
      error: `Could not send the sign-in email.${hint} Check server logs for details.`,
    };
  }

  return { ok: true, step: "code", email: normalizeEmail(email) };
}

export async function verifyOwnerLoginCodeAction(
  _prev: OwnerAuthFormState,
  formData: FormData,
): Promise<OwnerAuthFormState> {
  const ctx = await requireTenantContext();
  const email = String(formData.get("email") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();

  if (!email || !code) return { error: "Email and code are required." };

  const allowed = await isShopOwnerEmail(ctx.shop.id, email);
  if (!allowed) {
    return { error: "This email is not registered as the owner for this shop." };
  }

  const ok = await verifyLoginCode(email, code);
  if (!ok) {
    return { error: "Invalid or expired code.", step: "code", email: normalizeEmail(email) };
  }

  const shop = await prisma.shop.findUnique({
    where: { id: ctx.shop.id },
    select: { ownerId: true },
  });
  if (!shop) return { error: "Shop not found." };

  await createOwnerSession(shop.ownerId, ctx.shop.id, email);
  revalidateAdminPaths();
  redirect("/admin");
}

export async function signOutOwner() {
  await clearOwnerSession();
  revalidateAdminPaths();
  redirect("/");
}
