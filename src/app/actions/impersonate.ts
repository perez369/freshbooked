"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  createOwnerImpersonationToken,
  createOwnerSession,
  clearOwnerSession,
  verifyOwnerImpersonationToken,
} from "@/lib/owner-auth";
import { requirePlatformSession } from "@/lib/platform-auth";
import {
  defaultTenantHostname,
  getPlatformHosts,
  isLocalTenantHostname,
  normalizeHostname,
} from "@/lib/platform-host";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";

async function currentRequestOriginParts() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const protoHeader = h.get("x-forwarded-proto");
  const proto =
    protoHeader ??
    (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
  return { host, proto };
}

/** Prefer a reachable tenant origin for support impersonation. */
function tenantAdminOriginForShop(
  shop: { slug: string; domains: { hostname: string }[] },
  platformHost: string,
): string {
  const hostOnly = normalizeHostname(platformHost);
  const portMatch = platformHost.match(/:(\d+)$/);
  const port = portMatch?.[1];
  const isLocal = hostOnly === "localhost" || hostOnly === "127.0.0.1";

  if (isLocal) {
    const localHost = port ? `${shop.slug}.localhost:${port}` : `${shop.slug}.localhost`;
    return `http://${localHost}`;
  }

  const managed = defaultTenantHostname(shop.slug);
  const hostnames = shop.domains.map((d) => d.hostname);
  const pick =
    hostnames.find((h) => normalizeHostname(h) === managed) ??
    hostnames.find((h) => !isLocalTenantHostname(h)) ??
    hostnames[0] ??
    managed;

  return `https://${pick}`;
}

/** Platform → opens merchant admin as the shop owner (support). */
export async function startOwnerImpersonation(shopId: string): Promise<void> {
  let platform;
  try {
    platform = await requirePlatformSession();
  } catch {
    redirect("/login");
  }

  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      id: true,
      slug: true,
      ownerId: true,
      owner: { select: { email: true } },
      domains: { select: { hostname: true }, orderBy: { hostname: "asc" } },
    },
  });
  if (!shop) {
    redirect("/?error=impersonate_not_found");
  }

  const token = await createOwnerImpersonationToken({
    shopId: shop.id,
    userId: shop.ownerId,
    email: shop.owner.email,
    platformEmail: platform.email,
  });

  const { host } = await currentRequestOriginParts();
  const origin = tenantAdminOriginForShop(shop, host);
  redirect(`${origin}/admin/impersonate?token=${encodeURIComponent(token)}`);
}

/** Tenant host: exchange handoff token for an owner session. */
export async function completeOwnerImpersonation(token: string): Promise<void> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") {
    redirect("/");
  }

  const claims = await verifyOwnerImpersonationToken(token);
  if (!claims) {
    redirect("/admin/login?error=impersonate_expired");
  }

  if (claims.shopId !== ctx.shop.id) {
    redirect("/admin/login?error=impersonate_invalid");
  }

  const shop = await prisma.shop.findFirst({
    where: { id: claims.shopId, ownerId: claims.userId },
    select: { id: true },
  });
  if (!shop) {
    redirect("/admin/login?error=impersonate_invalid");
  }

  await createOwnerSession(claims.userId, claims.shopId, claims.email, {
    impersonatedBy: claims.platformEmail,
  });

  redirect("/admin");
}

/** End support session and return to the platform accounts list. */
export async function endOwnerImpersonation(): Promise<void> {
  await clearOwnerSession();

  const { host, proto } = await currentRequestOriginParts();
  const platformHosts = getPlatformHosts();
  const isLocal = host.includes("localhost") || host.startsWith("127.");
  if (isLocal) {
    const portMatch = host.match(/:(\d+)$/);
    const primary = platformHosts[0] ?? "localhost";
    const withPort =
      portMatch && !primary.includes(":")
        ? `${primary}:${portMatch[1]}`
        : primary.includes(":")
          ? primary
          : portMatch
            ? `localhost:${portMatch[1]}`
            : "localhost:3000";
    redirect(`http://${withPort}/`);
  }

  const primary = platformHosts[0] ?? "localhost:3000";
  redirect(`${proto}://${primary}/`);
}
