import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { prisma } from "@/lib/prisma";
import { normalizeEmail } from "@/lib/platform-auth";

const SESSION_COOKIE = "fb_owner_session";
const SESSION_TTL = "7d";

export type OwnerSession = {
  userId: string;
  shopId: string;
  email: string;
};

function sessionSecret(): Uint8Array {
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error("SESSION_SECRET must be set (min 16 characters).");
  }
  return new TextEncoder().encode(secret);
}

export async function isShopOwnerEmail(shopId: string, email: string): Promise<boolean> {
  const normalized = normalizeEmail(email);
  const shop = await prisma.shop.findFirst({
    where: { id: shopId, owner: { email: normalized } },
    select: { id: true },
  });
  return Boolean(shop);
}

export async function createOwnerSession(
  userId: string,
  shopId: string,
  email: string,
) {
  const normalized = normalizeEmail(email);
  const token = await new SignJWT({ userId, shopId, email: normalized })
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

export async function clearOwnerSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getOwnerSession(): Promise<OwnerSession | null> {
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

    const shop = await prisma.shop.findFirst({
      where: { id: shopId, ownerId: userId },
      select: { id: true },
    });
    if (!shop) return null;

    return { userId, shopId, email: normalizeEmail(email) };
  } catch {
    return null;
  }
}

export async function requireOwnerSession(shopId: string): Promise<OwnerSession> {
  const session = await getOwnerSession();
  if (!session || session.shopId !== shopId) {
    throw new Error("OWNER_AUTH_REQUIRED");
  }
  return session;
}
