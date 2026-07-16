import { createHash, randomInt } from "node:crypto";
import bcrypt from "bcryptjs";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { isPlatformHost } from "@/lib/platform-host";
import { headers } from "next/headers";
import { prisma } from "@/lib/prisma";
import { logEmailToConsole, sendTransactionalEmail } from "@/lib/transactional-email";

export const PLATFORM_ALLOWED_EMAIL = "perez369@yahoo.com";
const SESSION_COOKIE = "fb_platform_session";
const CODE_TTL_MS = 10 * 60 * 1000;
const SESSION_TTL = "7d";

export type PlatformSession = {
  email: string;
};

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function isAllowedPlatformEmail(email: string): boolean {
  return normalizeEmail(email) === PLATFORM_ALLOWED_EMAIL;
}

function sessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be set (min 16 characters).");
  }
  return new TextEncoder().encode(secret);
}

function hashCode(code: string): string {
  return createHash("sha256").update(code).digest("hex");
}

export function generateLoginCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, "0");
}

export async function storeLoginCode(email: string, code: string) {
  const normalized = normalizeEmail(email);
  const codeHash = await bcrypt.hash(code, 10);
  const expiresAt = new Date(Date.now() + CODE_TTL_MS);

  await prisma.platformLoginCode.deleteMany({ where: { email: normalized } });
  await prisma.platformLoginCode.create({
    data: { email: normalized, codeHash, expiresAt },
  });
}

export async function verifyLoginCode(email: string, code: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  const record = await prisma.platformLoginCode.findFirst({
    where: { email: normalized, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!record) return false;

  const ok = await bcrypt.compare(code, record.codeHash);
  if (ok) {
    await prisma.platformLoginCode.deleteMany({ where: { email: normalized } });
  }
  return ok;
}

export async function sendLoginCodeEmail(
  email: string,
  code: string,
  options?: { shopName?: string; audience?: "admin" | "member" },
) {
  const shopName = options?.shopName?.trim();
  const audience = options?.audience ?? (shopName ? "admin" : "platform");
  const subject =
    audience === "member" && shopName
      ? `Your ${shopName} sign-in code`
      : audience === "admin" && shopName
        ? `Your ${shopName} admin sign-in code`
        : "Your FreshBooked sign-in code";
  const text =
    audience === "member" && shopName
      ? `Your sign-in code for ${shopName} is ${code}. It expires in 10 minutes.\n\nIf you did not request this, you can ignore this email.`
      : shopName
        ? `Your admin sign-in code for ${shopName} is ${code}. It expires in 10 minutes.\n\nIf you did not request this, you can ignore this email.`
        : `Your sign-in code is ${code}. It expires in 10 minutes.\n\nIf you did not request this, you can ignore this email.`;
  const html =
    audience === "member" && shopName
      ? `<p>Your sign-in code for <strong>${shopName}</strong> is <strong>${code}</strong>.</p><p>It expires in 10 minutes.</p><p>If you did not request this, you can ignore this email.</p>`
      : shopName
        ? `<p>Your admin sign-in code for <strong>${shopName}</strong> is <strong>${code}</strong>.</p><p>It expires in 10 minutes.</p><p>If you did not request this, you can ignore this email.</p>`
        : `<p>Your sign-in code is <strong>${code}</strong>.</p><p>It expires in 10 minutes.</p><p>If you did not request this, you can ignore this email.</p>`;

  const key =
    process.env.MAILERSEND_API_KEY?.trim() ??
    process.env.SENDGRID_API_KEY?.trim() ??
    "";
  const from =
    process.env.MAILERSEND_FROM_EMAIL?.trim() ??
    process.env.SENDGRID_FROM_EMAIL?.trim() ??
    "";

  if (!key || !from) {
    if (process.env.NODE_ENV === "development") {
      logEmailToConsole(email, subject, text);
      return;
    }
    throw new Error("Email is not configured.");
  }

  await sendTransactionalEmail({ to: email, subject, text, html });
}

export async function createPlatformSession(email: string) {
  const normalized = normalizeEmail(email);
  const token = await new SignJWT({ email: normalized })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(SESSION_TTL)
    .sign(sessionSecret());

  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function clearPlatformSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getPlatformSession(): Promise<PlatformSession | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, sessionSecret());
    const email = payload.email;
    if (typeof email !== "string" || !isAllowedPlatformEmail(email)) return null;
    return { email: normalizeEmail(email) };
  } catch {
    return null;
  }
}

export async function isPlatformRequest(): Promise<boolean> {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "";
  return isPlatformHost(host);
}

export async function requirePlatformSession(): Promise<PlatformSession> {
  if (!(await isPlatformRequest())) {
    throw new Error("PLATFORM_HOST_REQUIRED");
  }
  const session = await getPlatformSession();
  if (!session) {
    throw new Error("PLATFORM_AUTH_REQUIRED");
  }
  return session;
}

/** Dev-only helper — not used in responses. */
export function loginCodeFingerprint(code: string): string {
  return hashCode(code).slice(0, 8);
}
