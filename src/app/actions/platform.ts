"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { isValidEmail } from "@/lib/email-utils";
import {
  isValidCustomHostname,
  normalizeHostname,
  slugify,
} from "@/lib/platform-host";
import { normalizeEmail } from "@/lib/platform-auth";
import { requirePlatformSession } from "@/lib/platform-auth";
import { parseMerchantType } from "@/lib/merchant-types";
import { ensureDefaultStorefrontLayout } from "@/lib/storefront-layout-db";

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

  let hostname: string | null = null;
  if (domainRaw) {
    if (!isValidCustomHostname(domainRaw)) {
      return {
        error:
          "Enter a valid domain (e.g. book.yourshop.com). It cannot match the platform host.",
      };
    }
    hostname = normalizeHostname(domainRaw);
    const taken = await prisma.shopDomain.findUnique({ where: { hostname } });
    if (taken) return { error: "That domain is already connected to another account." };
  }

  const existingSlug = await prisma.shop.findUnique({ where: { slug } });
  if (existingSlug) return { error: "That account id is already in use." };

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
        },
      });

      createdShopId = shop.id;

      if (hostname) {
        await tx.shopDomain.create({
          data: { shopId: shop.id, hostname },
        });
      }
    });

    await ensureDefaultStorefrontLayout(createdShopId);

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

  if (!shopId || !name) return { error: "Business name is required." };
  if (!merchantType) return { error: "Select a valid merchant type." };

  const slug = slugify(slugInput || name);
  if (!slug) return { error: "Could not generate a valid account id." };

  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop) return { error: "Account not found." };

  if (slug !== shop.slug) {
    const taken = await prisma.shop.findUnique({ where: { slug } });
    if (taken) return { error: "That account id is already in use." };
  }

  try {
    await prisma.shop.update({
      where: { id: shopId },
      data: { name, slug, tagline, merchantType },
    });
    revalidatePath("/");
    revalidatePath(`/accounts/${shopId}/edit`);
    return { ok: true };
  } catch {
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
    return { error: "Enter a valid domain (e.g. book.yourshop.com)." };
  }

  const hostname = normalizeHostname(domainRaw);
  const shop = await prisma.shop.findUnique({ where: { id: shopId } });
  if (!shop) return { error: "Account not found." };

  const taken = await prisma.shopDomain.findUnique({ where: { hostname } });
  if (taken) return { error: "That domain is already in use." };

  try {
    await prisma.shopDomain.create({ data: { shopId, hostname } });
    revalidatePath("/");
    revalidatePath(`/accounts/${shopId}/edit`);
    return { ok: true };
  } catch {
    return { error: "Could not add domain." };
  }
}

export async function removeDomain(domainId: string) {
  if (!(await assertPlatformAdmin())) return;
  const domain = await prisma.shopDomain.findUnique({ where: { id: domainId } });
  if (!domain) return;
  await prisma.shopDomain.delete({ where: { id: domainId } });
  revalidatePath("/");
  revalidatePath(`/accounts/${domain.shopId}/edit`);
}
