"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isValidEmail } from "@/lib/email-utils";
import {
  defaultTenantHostname,
  isManagedTenantHostname,
  isValidCustomHostname,
  normalizeHostname,
  slugify,
} from "@/lib/platform-host";
import { normalizeEmail } from "@/lib/platform-auth";
import { requirePlatformSession } from "@/lib/platform-auth";
import { parseMerchantType } from "@/lib/merchant-types";
import {
  parseShopFeaturesFromFormData,
  shopFeaturesToDb,
} from "@/lib/shop-features";
import { parsePlatformFeePercentInput } from "@/lib/square-billing-utils";
import { ensureDefaultStorefrontLayout } from "@/lib/storefront-layout-db";
import { ensureActiveShopTheme } from "@/lib/shop-theme";
import { ensureDefaultShopMenus } from "@/lib/storefront-menus";
import { ensureDefaultBlockCodes } from "@/lib/storefront-block-code";
import {
  addProjectDomain,
  isVercelDomainsConfigured,
  removeProjectDomain,
} from "@/lib/vercel-domains";

async function provisionCustomDomainOnVercel(hostname: string): Promise<string | null> {
  if (!isVercelDomainsConfigured()) return null;
  const result = await addProjectDomain(hostname);
  if (result.ok) return null;
  if (result.status === 400 || result.status === 409) return null;
  return result.error;
}

async function deprovisionCustomDomainOnVercel(hostname: string): Promise<string | null> {
  if (!isVercelDomainsConfigured()) return null;
  const result = await removeProjectDomain(hostname);
  if (result.ok || result.status === 404) return null;
  return result.error;
}

export type PlatformFormState = {
  error?: string;
  ok?: boolean;
};

async function assertPlatformAdmin() {
  try {
    await requirePlatformSession();
    return true;
  } catch {
    return false;
  }
}

async function upsertOwnerUser(
  tx: Prisma.TransactionClient,
  email: string,
  name: string,
) {
  const normalized = normalizeEmail(email);
  const trimmedName = name.trim();

  const existing = await tx.user.findUnique({ where: { email: normalized } });
  if (existing) {
    if (trimmedName && existing.name !== trimmedName) {
      return tx.user.update({
        where: { id: existing.id },
        data: { name: trimmedName },
      });
    }
    return existing;
  }

  return tx.user.create({
    data: {
      email: normalized,
      name: trimmedName || normalized,
      passwordHash: "!",
    },
  });
}

export async function createAccount(
  _prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  if (!(await assertPlatformAdmin())) {
    return { error: "Sign in required." };
  }

  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim() || null;
  const domainRaw = String(formData.get("domain") ?? "").trim();
  const ownerEmail = String(formData.get("ownerEmail") ?? "").trim();
  const ownerName = String(formData.get("ownerName") ?? "").trim();
  const merchantTypeRaw = String(formData.get("merchantType") ?? "").trim();
  const merchantType = parseMerchantType(merchantTypeRaw);
  const features = parseShopFeaturesFromFormData(formData);

  if (!name) return { error: "Business name is required." };
  if (!merchantType) return { error: "Select a valid merchant type." };
  if (!ownerEmail || !ownerName) {
    return { error: "Owner name and email are required." };
  }
  if (!isValidEmail(ownerEmail)) {
    return { error: "Enter a valid owner email address." };
  }

  const slug = slugify(slugInput || name);
  if (!slug) return { error: "Could not generate a valid account id." };

  const defaultHostname = defaultTenantHostname(slug);
  const customHostname = domainRaw ? normalizeHostname(domainRaw) : null;

  if (customHostname) {
    if (!isValidCustomHostname(domainRaw)) {
      return {
        error:
          "Enter a valid domain (e.g. luna1tutoring.com). It cannot match the platform host.",
      };
    }
    if (customHostname === defaultHostname) {
      // Already covered by the managed store subdomain — ignore duplicate.
    } else {
      const taken = await prisma.shopDomain.findUnique({
        where: { hostname: customHostname },
      });
      if (taken) {
        return { error: "That domain is already connected to another account." };
      }
    }
  }

  const existingSlug = await prisma.shop.findUnique({ where: { slug } });
  if (existingSlug) return { error: "That account id is already in use." };

  const defaultTaken = await prisma.shopDomain.findUnique({
    where: { hostname: defaultHostname },
  });
  if (defaultTaken) {
    return { error: "That account id is already in use." };
  }

  try {
    let createdShopId = "";

    await prisma.$transaction(async (tx) => {
      const owner = await upsertOwnerUser(tx, ownerEmail, ownerName);

      const shop = await tx.shop.create({
        data: {
          ownerId: owner.id,
          name,
          slug,
          tagline,
          merchantType,
          ...shopFeaturesToDb(features),
        },
      });

      createdShopId = shop.id;

      await tx.shopDomain.create({
        data: { shopId: shop.id, hostname: defaultHostname },
      });

      if (customHostname && customHostname !== defaultHostname) {
        await tx.shopDomain.create({
          data: { shopId: shop.id, hostname: customHostname },
        });
      }
    });

    await ensureDefaultStorefrontLayout(createdShopId);
    await ensureActiveShopTheme(createdShopId);
    await ensureDefaultShopMenus(createdShopId, features);
    await ensureDefaultBlockCodes(createdShopId);

    if (customHostname && customHostname !== defaultHostname) {
      const vercelError = await provisionCustomDomainOnVercel(customHostname);
      if (vercelError) {
        await prisma.shopDomain.deleteMany({
          where: { shopId: createdShopId, hostname: customHostname },
        });
        return {
          error: `Account created, but custom domain failed: ${vercelError}`,
        };
      }
    }

    revalidatePath("/");
    return { ok: true };
  } catch {
    return { error: "Could not create account." };
  }
}

export async function updateAccount(
  _prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  if (!(await assertPlatformAdmin())) {
    return { error: "Sign in required." };
  }

  const shopId = String(formData.get("shopId") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const slugInput = String(formData.get("slug") ?? "").trim();
  const tagline = String(formData.get("tagline") ?? "").trim() || null;
  const merchantTypeRaw = String(formData.get("merchantType") ?? "").trim();
  const merchantType = parseMerchantType(merchantTypeRaw);
  const features = parseShopFeaturesFromFormData(formData);
  const platformFeeBps = parsePlatformFeePercentInput(
    String(formData.get("platformFeePercent") ?? "0"),
  );

  if (!shopId || !name) return { error: "Business name is required." };
  if (!merchantType) return { error: "Select a valid merchant type." };
  if (platformFeeBps === null) {
    return { error: "Platform fee must be between 0 and 90%." };
  }

  const slug = slugify(slugInput || name);
  if (!slug) return { error: "Could not generate a valid account id." };

  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop) return { error: "Account not found." };

  if (slug !== shop.slug) {
    const taken = await prisma.shop.findUnique({ where: { slug } });
    if (taken) return { error: "That account id is already in use." };
  }

  try {
    await prisma.$transaction(async (tx) => {
      await tx.shop.update({
        where: { id: shopId },
        data: { name, slug, tagline, merchantType, platformFeeBps, ...shopFeaturesToDb(features) },
      });

      if (slug !== shop.slug) {
        const oldDefault = defaultTenantHostname(shop.slug);
        const newDefault = defaultTenantHostname(slug);

        const conflict = await tx.shopDomain.findUnique({
          where: { hostname: newDefault },
        });
        if (conflict && conflict.shopId !== shopId) {
          throw new Error("DEFAULT_HOST_TAKEN");
        }

        const existingDefault = await tx.shopDomain.findUnique({
          where: { hostname: oldDefault },
        });
        if (existingDefault?.shopId === shopId) {
          await tx.shopDomain.update({
            where: { id: existingDefault.id },
            data: { hostname: newDefault },
          });
        } else if (!conflict) {
          await tx.shopDomain.create({
            data: { shopId, hostname: newDefault },
          });
        }
      }
    });
    revalidatePath("/");
    revalidatePath(`/accounts/${shopId}/edit`);
    return { ok: true };
  } catch (e) {
    if (e instanceof Error && e.message === "DEFAULT_HOST_TAKEN") {
      return { error: "That account id is already in use." };
    }
    return { error: "Could not update account." };
  }
}

export async function updateShopOwner(
  _prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  if (!(await assertPlatformAdmin())) {
    return { error: "Sign in required." };
  }

  const shopId = String(formData.get("shopId") ?? "");
  const ownerEmail = String(formData.get("ownerEmail") ?? "").trim();
  const ownerName = String(formData.get("ownerName") ?? "").trim();

  if (!shopId || !ownerEmail || !ownerName) {
    return { error: "Owner name and email are required." };
  }
  if (!isValidEmail(ownerEmail)) {
    return { error: "Enter a valid owner email address." };
  }

  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop) return { error: "Account not found." };

  try {
    await prisma.$transaction(async (tx) => {
      const owner = await upsertOwnerUser(tx, ownerEmail, ownerName);
      await tx.shop.update({
        where: { id: shopId },
        data: { ownerId: owner.id },
      });
    });

    revalidatePath("/");
    revalidatePath(`/accounts/${shopId}/edit`);
    return { ok: true };
  } catch {
    return { error: "Could not update owner." };
  }
}

export async function addDomainToAccount(
  _prev: PlatformFormState,
  formData: FormData,
): Promise<PlatformFormState> {
  if (!(await assertPlatformAdmin())) {
    return { error: "Sign in required." };
  }

  const shopId = String(formData.get("shopId") ?? "");
  const domainRaw = String(formData.get("domain") ?? "").trim();

  if (!shopId || !domainRaw) return { error: "Account and domain are required." };
  if (!isValidCustomHostname(domainRaw)) {
    return { error: "Enter a valid domain (e.g. luna1tutoring.com)." };
  }

  const hostname = normalizeHostname(domainRaw);
  if (isManagedTenantHostname(hostname)) {
    return { error: "That host is reserved for FreshBooked store subdomains." };
  }

  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop) return { error: "Account not found." };

  const taken = await prisma.shopDomain.findUnique({ where: { hostname } });
  if (taken) return { error: "That domain is already in use." };

  const vercelError = await provisionCustomDomainOnVercel(hostname);
  if (vercelError) return { error: vercelError };

  try {
    await prisma.shopDomain.create({ data: { shopId, hostname } });
    revalidatePath("/");
    revalidatePath(`/accounts/${shopId}/edit`);
    return { ok: true };
  } catch {
    await deprovisionCustomDomainOnVercel(hostname);
    return { error: "Could not add domain." };
  }
}

export async function removeDomain(domainId: string) {
  if (!(await assertPlatformAdmin())) return;
  const domain = await prisma.shopDomain.findUnique({ where: { id: domainId } });
  if (!domain) return;
  // Managed `{slug}.store.freshbooked.com` hosts stay attached to the account.
  if (isManagedTenantHostname(domain.hostname)) return;

  const vercelError = await deprovisionCustomDomainOnVercel(domain.hostname);
  if (vercelError) {
    console.error("[FreshBooked] Failed to remove domain from Vercel:", vercelError);
  }

  await prisma.shopDomain.delete({ where: { id: domainId } });
  revalidatePath("/");
  revalidatePath(`/accounts/${domain.shopId}/edit`);
}
