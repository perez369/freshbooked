"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOwnerSession } from "@/lib/owner-auth";
import { isCancellationPolicy } from "@/lib/cancellation-policy";
import {
  isManagedTenantHostname,
  isValidCustomHostname,
  normalizeHostname,
} from "@/lib/platform-host";
import { resolveRequestContext } from "@/lib/request-context";
import { isValidTimeZone } from "@/lib/timezone";
import {
  addProjectDomain,
  buildDnsInstructions,
  getDomainConfig,
  getProjectDomain,
  isVercelDomainsConfigured,
  removeProjectDomain,
  verifyProjectDomain,
  type VercelDnsRecord,
  type VercelVerificationChallenge,
} from "@/lib/vercel-domains";

export type DomainFormState = {
  error?: string;
  ok?: boolean;
};

export type DomainStatus = {
  id: string;
  hostname: string;
  managed: boolean;
  verified: boolean | null;
  misconfigured: boolean | null;
  dnsRecords: VercelDnsRecord[];
  verification: VercelVerificationChallenge[];
};

async function getAuthedShopId(): Promise<string | null> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return null;
  try {
    await requireOwnerSession(ctx.shop.id);
    return ctx.shop.id;
  } catch {
    return null;
  }
}

async function loadDomainStatus(
  id: string,
  hostname: string,
  managed: boolean,
): Promise<DomainStatus> {
  if (managed || !isVercelDomainsConfigured()) {
    return {
      id,
      hostname,
      managed,
      verified: managed ? true : null,
      misconfigured: managed ? false : null,
      dnsRecords: managed
        ? []
        : buildDnsInstructions({ hostname }),
      verification: [],
    };
  }

  const [domainResult, configResult] = await Promise.all([
    getProjectDomain(hostname),
    getDomainConfig(hostname),
  ]);

  const projectDomain = domainResult.ok ? domainResult.data : null;
  const config = configResult.ok ? configResult.data : null;
  const verification = projectDomain?.verification ?? [];

  return {
    id,
    hostname,
    managed,
    verified: projectDomain?.verified ?? null,
    misconfigured: config?.misconfigured ?? null,
    dnsRecords: buildDnsInstructions({
      hostname,
      config,
      verification,
    }),
    verification,
  };
}

export async function listShopDomainStatuses(): Promise<DomainStatus[]> {
  const shopId = await getAuthedShopId();
  if (!shopId) return [];

  const domains = await prisma.shopDomain.findMany({
    where: { shopId },
    orderBy: { hostname: "asc" },
    select: { id: true, hostname: true },
  });

  return Promise.all(
    domains.map((d) =>
      loadDomainStatus(d.id, d.hostname, isManagedTenantHostname(d.hostname)),
    ),
  );
}

export async function addShopCustomDomain(
  _prev: DomainFormState,
  formData: FormData,
): Promise<DomainFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  if (!isVercelDomainsConfigured()) {
    return {
      error: "Custom domains are not configured yet. Contact support.",
    };
  }

  const domainRaw = String(formData.get("domain") ?? "").trim();
  if (!domainRaw) return { error: "Domain is required." };
  if (!isValidCustomHostname(domainRaw)) {
    return { error: "Enter a valid domain (e.g. luna1tutoring.com)." };
  }

  const hostname = normalizeHostname(domainRaw);
  if (isManagedTenantHostname(hostname)) {
    return { error: "That host is reserved for FreshBooked store subdomains." };
  }

  const taken = await prisma.shopDomain.findUnique({ where: { hostname } });
  if (taken) {
    return taken.shopId === shopId
      ? { error: "That domain is already connected to your shop." }
      : { error: "That domain is already in use." };
  }

  const vercel = await addProjectDomain(hostname);
  if (!vercel.ok) {
    // Domain may already exist on the project from a prior attempt — continue if we can read it.
    if (vercel.status !== 400 && vercel.status !== 409) {
      return { error: vercel.error };
    }
    const existing = await getProjectDomain(hostname);
    if (!existing.ok) {
      return { error: vercel.error };
    }
  }

  try {
    await prisma.shopDomain.create({ data: { shopId, hostname } });
  } catch {
    return { error: "Could not save domain." };
  }

  revalidatePath("/admin/domain");
  revalidatePath("/");
  return { ok: true };
}

export async function removeShopCustomDomain(domainId: string): Promise<DomainFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const domain = await prisma.shopDomain.findFirst({
    where: { id: domainId, shopId },
  });
  if (!domain) return { error: "Domain not found." };
  if (isManagedTenantHostname(domain.hostname)) {
    return { error: "The default store subdomain cannot be removed." };
  }

  if (isVercelDomainsConfigured()) {
    const removed = await removeProjectDomain(domain.hostname);
    // 404 = already gone on Vercel; safe to clear our DB row.
    if (!removed.ok && removed.status !== 404) {
      return { error: removed.error };
    }
  }

  await prisma.shopDomain.delete({ where: { id: domain.id } });
  revalidatePath("/admin/domain");
  revalidatePath("/");
  return { ok: true };
}

export async function refreshShopDomainStatus(domainId: string): Promise<DomainFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const domain = await prisma.shopDomain.findFirst({
    where: { id: domainId, shopId },
  });
  if (!domain) return { error: "Domain not found." };
  if (isManagedTenantHostname(domain.hostname)) return { ok: true };

  if (!isVercelDomainsConfigured()) {
    return { error: "Custom domains are not configured yet." };
  }

  const verified = await verifyProjectDomain(domain.hostname);
  if (!verified.ok && verified.status !== 400) {
    // 400 often means "not ready yet" — still refresh the page to show current DNS status.
    const current = await getProjectDomain(domain.hostname);
    if (!current.ok) return { error: verified.error };
  }

  revalidatePath("/admin/domain");
  return { ok: true };
}

export async function saveShopTimezone(
  _prev: DomainFormState,
  formData: FormData,
): Promise<DomainFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const timezone = String(formData.get("timezone") ?? "").trim();
  if (!isValidTimeZone(timezone)) {
    return { error: "Choose a valid timezone." };
  }

  try {
    await prisma.shop.update({
      where: { id: shopId },
      data: { timezone },
    });
    revalidatePath("/admin/settings");
    revalidatePath("/admin/schedule");
    revalidatePath("/admin/availability");
    revalidatePath("/admin");
    revalidatePath("/");
    return { ok: true };
  } catch {
    return { error: "Could not save timezone." };
  }
}

export async function saveCancellationPolicy(
  _prev: DomainFormState,
  formData: FormData,
): Promise<DomainFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const policy = String(formData.get("cancellationPolicy") ?? "").trim();
  if (!isCancellationPolicy(policy)) {
    return { error: "Choose a valid cancellation policy." };
  }

  const hoursRaw = String(formData.get("cancellationMinHoursBefore") ?? "").trim();
  const hours = hoursRaw === "" ? 0 : Number(hoursRaw);
  if (!Number.isInteger(hours) || hours < 0 || hours > 24 * 30) {
    return { error: "Minimum hours must be a whole number from 0 to 720." };
  }

  try {
    await prisma.shop.update({
      where: { id: shopId },
      data: {
        cancellationPolicy: policy,
        cancellationMinHoursBefore: hours,
      },
    });
    revalidatePath("/admin/settings");
    revalidatePath("/admin/schedule");
    revalidatePath("/");
    return { ok: true };
  } catch {
    return { error: "Could not save cancellation settings." };
  }
}
