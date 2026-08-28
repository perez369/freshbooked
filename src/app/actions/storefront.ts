"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import { addContentBlockToLayout } from "@/lib/storefront-layout-db";

export type StorefrontFormState = {
  error?: string;
  ok?: boolean;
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

export async function updateStorefrontSettings(
  _prev: StorefrontFormState,
  formData: FormData,
): Promise<StorefrontFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const taglineRaw = formData.get("tagline");
  const tagline =
    typeof taglineRaw === "string" ? taglineRaw.trim() || null : undefined;
  const accentColor = String(formData.get("accentColor") ?? "").trim() || null;

  try {
    await prisma.shop.update({
      where: { id: shopId },
      data: {
        ...(tagline !== undefined ? { tagline } : {}),
        accentColor,
      },
    });
    revalidatePath("/");
    revalidatePath("/admin/storefront");
    revalidatePath("/admin/storefront/blocks");
    return { ok: true };
  } catch {
    return { error: "Could not save settings." };
  }
}

export async function updateStorefrontBlockCopy(
  blockType: string,
  _prev: StorefrontFormState,
  formData: FormData,
): Promise<StorefrontFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const data: Record<string, string | null> = {};

  if (blockType === "hero") {
    data.heroHeadline = String(formData.get("heroHeadline") ?? "").trim() || null;
    data.heroSubtext = String(formData.get("heroSubtext") ?? "").trim() || null;
  } else if (blockType === "about") {
    data.aboutText = String(formData.get("aboutText") ?? "").trim() || null;
  } else if (blockType === "contact") {
    data.contactEmail = String(formData.get("contactEmail") ?? "").trim() || null;
    data.contactPhone = String(formData.get("contactPhone") ?? "").trim() || null;
    data.addressLine = String(formData.get("addressLine") ?? "").trim() || null;
  } else if (blockType === "calendar_subscribe") {
    data.calendarBlockHeadline =
      String(formData.get("calendarBlockHeadline") ?? "").trim() || null;
    data.calendarBlockBody = String(formData.get("calendarBlockBody") ?? "").trim() || null;
    data.calendarPageHeadline =
      String(formData.get("calendarPageHeadline") ?? "").trim() || null;
    data.calendarPageBody = String(formData.get("calendarPageBody") ?? "").trim() || null;
  } else {
    return { error: "This block has no copy settings." };
  }

  try {
    await prisma.shop.update({
      where: { id: shopId },
      data,
    });
    revalidatePath("/");
    revalidatePath("/calendar");
    revalidatePath("/admin/storefront");
    revalidatePath("/admin/storefront/blocks");
    return { ok: true };
  } catch {
    return { error: "Could not save block settings." };
  }
}

export type ContentBlockFormState = {
  error?: string;
  ok?: boolean;
  layoutBlockId?: string;
};

async function parseRequiredPlanId(
  shopId: string,
  raw: string,
  isContentCreator: boolean,
): Promise<string | null | { error: string }> {
  if (!isContentCreator) return null;

  const value = raw.trim();
  if (!value) return null;

  const plan = await prisma.contentPlan.findFirst({
    where: { id: value, shopId },
    select: { id: true },
  });
  if (!plan) return { error: "Invalid plan selected." };
  return plan.id;
}

export async function addContentBlock(
  _prev: ContentBlockFormState,
  formData: FormData,
): Promise<ContentBlockFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const ctx = await resolveRequestContext();
  const isContentCreator =
    ctx.kind === "tenant" && ctx.shop.features.memberships;

  const title = String(formData.get("title") ?? "").trim() || null;
  const body = String(formData.get("body") ?? "").trim();
  const kind = String(formData.get("kind") ?? "text").trim();
  const requiredPlanResult = await parseRequiredPlanId(
    shopId,
    String(formData.get("requiredPlanId") ?? ""),
    isContentCreator,
  );
  if (typeof requiredPlanResult === "object" && requiredPlanResult !== null && "error" in requiredPlanResult) {
    return requiredPlanResult;
  }

  if (!body) return { error: "Content body is required." };

  const maxOrder = await prisma.shopContentBlock.aggregate({
    where: { shopId },
    _max: { sortOrder: true },
  });
  const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

  try {
    const created = await prisma.shopContentBlock.create({
      data: {
        shopId,
        kind,
        title,
        body,
        sortOrder,
        visible: true,
        requiredPlanId: requiredPlanResult,
      },
    });
    const shopThemeId = String(formData.get("shopThemeId") ?? "").trim() || undefined;
    await addContentBlockToLayout(shopId, created.id, shopThemeId);
    const layoutBlock = await prisma.shopStorefrontBlock.findFirst({
      where: {
        shopId,
        contentBlockId: created.id,
        ...(shopThemeId ? { shopThemeId } : {}),
      },
      select: { id: true },
    });
    revalidatePath("/");
    revalidatePath("/admin/content");
    revalidatePath("/admin/storefront");
    revalidatePath("/admin/storefront/blocks");
    if (shopThemeId) {
      revalidatePath(`/admin/storefront/${shopThemeId}/blocks`);
    }
    return { ok: true, layoutBlockId: layoutBlock?.id };
  } catch {
    return { error: "Could not add content block." };
  }
}

export async function updateContentBlock(
  _prev: ContentBlockFormState,
  formData: FormData,
): Promise<ContentBlockFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const ctx = await resolveRequestContext();
  const isContentCreator =
    ctx.kind === "tenant" && ctx.shop.features.memberships;

  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim() || null;
  const body = String(formData.get("body") ?? "").trim();
  const kind = String(formData.get("kind") ?? "text").trim();
  const visible = formData.get("visible") === "true";
  const requiredPlanResult = await parseRequiredPlanId(
    shopId,
    String(formData.get("requiredPlanId") ?? ""),
    isContentCreator,
  );
  if (typeof requiredPlanResult === "object" && requiredPlanResult !== null && "error" in requiredPlanResult) {
    return requiredPlanResult;
  }

  if (!id || !body) return { error: "Content body is required." };

  const block = await prisma.shopContentBlock.findFirst({ where: { id, shopId } });
  if (!block) return { error: "Content block not found." };

  try {
    await prisma.shopContentBlock.update({
      where: { id },
      data: {
        kind,
        title,
        body,
        visible,
        requiredPlanId: isContentCreator ? requiredPlanResult : null,
      },
    });
    revalidatePath("/");
    revalidatePath("/admin/content");
    revalidatePath("/admin/storefront/blocks");
    return { ok: true };
  } catch {
    return { error: "Could not update content block." };
  }
}

export async function deleteContentBlock(
  _prev: ContentBlockFormState,
  formData: FormData,
): Promise<ContentBlockFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing block." };

  const block = await prisma.shopContentBlock.findFirst({ where: { id, shopId } });
  if (!block) return { error: "Content block not found." };

  try {
    await prisma.shopStorefrontBlock.deleteMany({
      where: { shopId, contentBlockId: id },
    });
    await prisma.shopContentBlock.delete({ where: { id } });
    revalidatePath("/");
    revalidatePath("/admin/content");
    revalidatePath("/admin/storefront/blocks");
    return { ok: true };
  } catch {
    return { error: "Could not remove content block." };
  }
}
