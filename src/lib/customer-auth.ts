import { randomBytes } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/platform-auth";

const SESSION_COOKIE = "fb_customer_session";
const SESSION_TTL = "30d";

export type CustomerSession = {
  userId: string;
  shopId: string;
  email: string;
  name: string;
};

function sessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be set (min 16 characters).");
  }
  return new TextEncoder().encode(secret);
}

export function generateCalendarFeedToken(): string {
  return randomBytes(24).toString("hex");
}

export async function upsertCustomerUser(email: string, name?: string) {
  const normalized = normalizeEmail(email);
  const existing = await prisma.user.findUnique({ where: { email: normalized } });
  if (existing) {
    if (name?.trim() && existing.name !== name.trim()) {
      return prisma.user.update({
        where: { id: existing.id },
        data: { name: name.trim() },
      });
    }
    return existing;
  }

  return prisma.user.create({
    data: {
      email: normalized,
      name: name?.trim() || normalized.split("@")[0] || "Member",
      passwordHash: "!",
    },
  });
}

export async function createCustomerSession(
  userId: string,
  shopId: string,
  email: string,
  name: string,
) {
  const normalized = normalizeEmail(email);
  const token = await new SignJWT({ userId, shopId, email: normalized, name })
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
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function clearCustomerSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getCustomerSession(): Promise<CustomerSession | null> {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const { payload } = await jwtVerify(token, sessionSecret());
    const userId = payload.userId;
    const shopId = payload.shopId;
    const email = payload.email;
    if (
      typeof userId !== "string" ||
      typeof shopId !== "string" ||
      typeof email !== "string"
    ) {
      return null;
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, name: true },
    });
    if (!user) return null;

    return {
      userId,
      shopId,
      email: normalizeEmail(user.email),
      name: user.name,
    };
  } catch {
    return null;
  }
}

export async function requireCustomerSession(shopId: string): Promise<CustomerSession> {
  const session = await getCustomerSession();
  if (!session || session.shopId !== shopId) {
    throw new Error("CUSTOMER_AUTH_REQUIRED");
  }
  return session;
}

export async function getActiveSubscription(shopId: string, userId: string) {
  return prisma.contentSubscription.findFirst({
    where: {
      shopId,
      userId,
      status: { in: ["active", "past_due"] },
    },
    include: {
      plan: {
        select: {
          id: true,
          name: true,
          priceCents: true,
          interval: true,
          description: true,
          features: true,
        },
      },
    },
  });
}

/** Ensure a per-shop customer membership (and calendar feed token) exists. */
export async function ensureShopCustomerMembership(shopId: string, userId: string) {
  const existing = await prisma.shopCustomerMembership.findUnique({
    where: { shopId_userId: { shopId, userId } },
  });
  if (existing) return existing;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { email: true },
  });
  const customerEmail = user ? normalizeEmail(user.email) : null;

  return prisma.shopCustomerMembership.create({
    data: {
      shopId,
      userId,
      customerEmail,
      calendarFeedToken: generateCalendarFeedToken(),
    },
  });
}

export async function getShopCustomerMembership(shopId: string, userId: string) {
  return prisma.shopCustomerMembership.findUnique({
    where: { shopId_userId: { shopId, userId } },
  });
}
