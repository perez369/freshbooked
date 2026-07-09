"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import {
  createPlatformSession,
  clearPlatformSession,
  generateLoginCode,
  isAllowedPlatformEmail,
  isPlatformRequest,
  sendLoginCodeEmail,
  storeLoginCode,
  verifyLoginCode,
} from "@/lib/platform-auth";

export type AuthFormState = {
  error?: string;
  ok?: boolean;
  step?: "code";
  email?: string;
};

async function assertPlatformHost(): Promise<boolean> {
  return isPlatformRequest();
}

export async function requestLoginCode(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertPlatformHost())) {
    return { error: "Sign-in is only available on the platform site." };
  }

  const email = String(formData.get("email") ?? "").trim();
  if (!email) return { error: "Email is required." };

  if (!isAllowedPlatformEmail(email)) {
    return { error: "This email is not authorized for platform access." };
  }

  const code = generateLoginCode();
  await storeLoginCode(email, code);

  try {
    await sendLoginCodeEmail(email, code);
  } catch (err) {
    console.error("[FreshBooked login] Email send failed:", err);
    if (process.env.NODE_ENV === "development") {
      // Code is already stored — let dev continue using the terminal log fallback.
      return { ok: true, step: "code", email: email.trim().toLowerCase() };
    }
    const hint =
      err instanceof Error && err.message.includes("MailerSend")
        ? " Check that your MailerSend domain and from address are verified."
        : "";
    return {
      error: `Could not send the sign-in email.${hint} Check server logs for details.`,
    };
  }

  return { ok: true, step: "code", email: email.trim().toLowerCase() };
}

export async function verifyLoginCodeAction(
  _prev: AuthFormState,
  formData: FormData,
): Promise<AuthFormState> {
  if (!(await assertPlatformHost())) {
    return { error: "Sign-in is only available on the platform site." };
  }

  const email = String(formData.get("email") ?? "").trim();
  const code = String(formData.get("code") ?? "").trim();

  if (!email || !code) return { error: "Email and code are required." };
  if (!isAllowedPlatformEmail(email)) {
    return { error: "This email is not authorized for platform access." };
  }

  const ok = await verifyLoginCode(email, code);
  if (!ok) {
    return { error: "Invalid or expired code.", step: "code", email: email.toLowerCase() };
  }

  await createPlatformSession(email);
  revalidatePath("/");
  revalidatePath("/login");
  redirect("/");
}

export async function signOutPlatform() {
  if (!(await assertPlatformHost())) return;
  await clearPlatformSession();
  revalidatePath("/");
  redirect("/login");
}
