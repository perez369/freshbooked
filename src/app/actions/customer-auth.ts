"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  clearCustomerSession,
  createCustomerSession,
  ensureShopCustomerMembership,
  getCustomerSession,
  upsertCustomerUser,
} from "@/lib/customer-auth";
import {
  generateLoginCode,
  normalizeEmail,
  sendLoginCodeEmail,
  storeLoginCode,
  verifyLoginCode,
} from "@/lib/platform-auth";
import { isValidEmail } from "@/lib/email-utils";
import { prisma } from "@/lib/prisma";
import { requireTenantContext } from "@/lib/request-context";

export type CustomerAuthFormState = {
  error?: string;
  ok?: boolean;
  step?: "code";
  email?: string;
};

function revalidateCustomerPaths() {
  revalidatePath("/");
  revalidatePath("/account");
  revalidatePath("/account/login");
}

export async function requestCustomerLoginCode(
  _prev: CustomerAuthFormState,
  formData: FormData,
): Promise<CustomerAuthFormState> {
  const ctx = await requireTenantContext();

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };
  if (!isValidEmail(email)) return { error: "Enter a valid email address." };

  const code = generateLoginCode();
  await storeLoginCode(email, code);

  try {
    await sendLoginCodeEmail(email, code, { shopName: ctx.shop.name, audience: "member" });
  } catch (err) {
    console.error("[FreshBooked customer login] Email send failed:", err);
    if (process.env.NODE_ENV === "development") {
      return { ok: true, step: "code", email: normalizeEmail(email) };
    }
    return { error: "Could not send the sign-in email. Try again shortly." };
  }

  return { ok: true, step: "code", email: normalizeEmail(email) };
}

export async function verifyCustomerLoginCodeAction(
  _prev: CustomerAuthFormState,
  formData: FormData,
): Promise<CustomerAuthFormState> {
  const ctx = await requireTenantContext();

  const email = String(formData.get("email") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();

  if (!email || !code) return { error: "Email and code are required." };

  const ok = await verifyLoginCode(email, code);
  if (!ok) {
    return { error: "Invalid or expired code.", step: "code", email: normalizeEmail(email) };
  }

  const user = await upsertCustomerUser(email);
  await ensureShopCustomerMembership(ctx.shop.id, user.id);
  await createCustomerSession(user.id, ctx.shop.id, user.email, user.name);
  revalidateCustomerPaths();
  const next = String(formData.get("next") ?? "").trim();
  if (next.startsWith("/") && !next.startsWith("//")) {
    redirect(next);
  }
  redirect("/account");
}

export type CustomerProfileFormState = {
  error?: string;
  ok?: boolean;
};

export async function updateCustomerProfile(
  _prev: CustomerProfileFormState,
  formData: FormData,
): Promise<CustomerProfileFormState> {
  const ctx = await requireTenantContext();
  const session = await getCustomerSession();
  if (!session || session.shopId !== ctx.shop.id) {
    return { error: "Sign in required." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  if (!name) return { error: "Name is required." };
  if (name.length > 80) return { error: "Name is too long." };
  if (phone && phone.length > 30) return { error: "Phone number is too long." };

  try {
    await prisma.shopCustomerMembership.update({
      where: { shopId_userId: { shopId: ctx.shop.id, userId: session.userId } },
      data: {
        customerEmail: session.email,
        customerPhone: phone,
      },
    });

    const user = await prisma.user.update({
      where: { id: session.userId },
      data: { name },
      select: { id: true, email: true, name: true },
    });
    await createCustomerSession(user.id, ctx.shop.id, user.email, user.name);
    revalidateCustomerPaths();
    return { ok: true };
  } catch (error) {
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === "P2002"
    ) {
      return { error: "That email or phone is already used by another customer in this shop." };
    }
    return { error: "Could not save your profile." };
  }
}

export async function signOutCustomer() {
  await clearCustomerSession();
  revalidateCustomerPaths();
  redirect("/");
}
