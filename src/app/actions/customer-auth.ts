"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  clearCustomerSession,
  createCustomerSession,
  upsertCustomerUser,
} from "@/lib/customer-auth";
import {
  generateLoginCode,
  normalizeEmail,
  sendLoginCodeEmail,
  storeLoginCode,
  verifyLoginCode,
} from "@/lib/platform-auth";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { isValidEmail } from "@/lib/email-utils";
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
  if (!isContentCreatorMerchant(ctx.shop.merchantType)) {
    return { error: "Member login is only available for content creators." };
  }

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
  if (!isContentCreatorMerchant(ctx.shop.merchantType)) {
    return { error: "Member login is only available for content creators." };
  }

  const email = String(formData.get("email") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();

  if (!email || !code) return { error: "Email and code are required." };

  const ok = await verifyLoginCode(email, code);
  if (!ok) {
    return { error: "Invalid or expired code.", step: "code", email: normalizeEmail(email) };
  }

  const user = await upsertCustomerUser(email, name || undefined);
  await createCustomerSession(user.id, ctx.shop.id, user.email, user.name);
  revalidateCustomerPaths();
  redirect("/account");
}

export async function signOutCustomer() {
  await clearCustomerSession();
  revalidateCustomerPaths();
  redirect("/");
}
