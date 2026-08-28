"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  builtinBlocksForFeatures,
  isMultiInstanceBlock,
  isStorefrontBlockType,
  type StorefrontBlockType,
} from "@/lib/storefront-blocks";
import { ensureDefaultBlockCodes, listShopBlockCodes } from "@/lib/storefront-block-code";
import { featuresFromShop } from "@/lib/shop-features";
import { ensureActiveShopTheme } from "@/lib/shop-theme";
import { layoutScopeWhere } from "@/lib/storefront-layout-scope";
import {
  addContentBlockToLayout,
  ensureDefaultStorefrontLayout,
  getStorefrontLayout,
} from "@/lib/storefront-layout-db";

export type LayoutFormState = {
  error?: string;
  ok?: boolean;
  blockId?: string;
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

async function resolveThemeId(shopId: string, shopThemeId?: string | null) {
  if (shopThemeId) {
    const row = await prisma.shopTheme.findFirst({
      where: { id: shopThemeId, shopId },
      select: { id: true },
    });
    return row?.id ?? null;
  }
  return (await ensureActiveShopTheme(shopId)).shopThemeId;
}

function revalidateLayoutPaths(shopThemeId?: string, shopPageId?: string | null) {
  revalidatePath("/");
  revalidatePath("/admin/pages");
  revalidatePath("/admin/storefront");
  revalidatePath("/admin/storefront/blocks");
  if (shopThemeId) {
    revalidatePath(`/admin/storefront/${shopThemeId}/blocks`);
    if (shopPageId) {
      revalidatePath(`/admin/storefront/${shopThemeId}/pages/${shopPageId}/blocks`);
    }
  }
}

async function revalidateAfterLayoutChange(block: {
  shopThemeId: string;
  shopPageId: string | null;
}) {
  revalidateLayoutPaths(block.shopThemeId, block.shopPageId);
  if (block.shopPageId) {
    const page = await prisma.shopPage.findUnique({
      where: { id: block.shopPageId },
      select: { slug: true },
    });
    if (page) revalidatePath(`/pages/${page.slug}`);
  }
}

export async function getStorefrontLayoutForAdmin(
  shopId: string,
  shopThemeId?: string,
  shopPageId?: string | null,
) {
  return getStorefrontLayout(shopId, shopThemeId, shopPageId);
}

export async function saveStorefrontLayoutOrder(
  orderedIds: string[],
): Promise<LayoutFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  if (orderedIds.length === 0) return { error: "Layout cannot be empty." };

  const blocks = await prisma.shopStorefrontBlock.findMany({
    where: { shopId, id: { in: orderedIds } },
    select: { id: true, shopThemeId: true, shopPageId: true },
  });
  if (blocks.length !== orderedIds.length) {
    return { error: "Invalid layout order." };
  }
  const themeIds = new Set(blocks.map((b) => b.shopThemeId));
  if (themeIds.size !== 1) return { error: "Invalid layout order." };
  const shopThemeId = blocks[0]?.shopThemeId;
  const pageIds = new Set(blocks.map((b) => b.shopPageId));
  if (pageIds.size !== 1) return { error: "Invalid layout order." };
  const shopPageId = blocks[0]?.shopPageId ?? null;

  const themeBlockCount = await prisma.shopStorefrontBlock.count({
    where: layoutScopeWhere(shopThemeId, shopPageId),
  });
  if (orderedIds.length !== themeBlockCount) {
    return { error: "Invalid layout order." };
  }

  try {
    await prisma.$transaction(
      orderedIds.map((id, index) =>
        prisma.shopStorefrontBlock.update({
          where: { id },
          data: { sortOrder: index },
        }),
      ),
    );
    await revalidateAfterLayoutChange({ shopThemeId, shopPageId });
    return { ok: true };
  } catch {
    return { error: "Could not save layout order." };
  }
}

export async function toggleStorefrontBlockVisibility(
  blockId: string,
  visible: boolean,
): Promise<LayoutFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const block = await prisma.shopStorefrontBlock.findFirst({
    where: { id: blockId, shopId },
  });
  if (!block) return { error: "Block not found." };

  try {
    await prisma.shopStorefrontBlock.update({
      where: { id: blockId },
      data: { visible },
    });
    await revalidateAfterLayoutChange(block);
    return { ok: true };
  } catch {
    return { error: "Could not update block." };
  }
}

async function getBuiltinBlocksForShop(shopId: string): Promise<StorefrontBlockType[]> {
  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      featureScheduling: true,
      featureMemberships: true,
      featureEvents: true,
      featurePayments: true,
    },
  });
  if (!shop) return builtinBlocksForFeatures({ scheduling: true, memberships: false, events: false });
  return builtinBlocksForFeatures(featuresFromShop(shop));
}

export async function addStorefrontBlock(
  blockType: string,
  contentBlockId?: string,
  shopThemeId?: string,
  shopPageId?: string | null,
): Promise<LayoutFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  if (!isStorefrontBlockType(blockType)) return { error: "Invalid block type." };

  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return { error: "Theme not found." };

  const scope = layoutScopeWhere(themeId, shopPageId);

  if (shopPageId) {
    const page = await prisma.shopPage.findFirst({
      where: { id: shopPageId, shopId },
      select: { id: true },
    });
    if (!page) return { error: "Page not found." };
  } else {
    await ensureDefaultStorefrontLayout(shopId, themeId);
  }
  await ensureDefaultBlockCodes(shopId, themeId);

  if (blockType === "content") {
    if (!contentBlockId) return { error: "Select a content block." };
    const content = await prisma.shopContentBlock.findFirst({
      where: { id: contentBlockId, shopId },
    });
    if (!content) return { error: "Content block not found." };

    const existing = await prisma.shopStorefrontBlock.findFirst({
      where: { ...scope, contentBlockId },
    });
    if (existing) return { error: "That content block is already on the page." };

    await addContentBlockToLayout(shopId, contentBlockId, themeId, shopPageId);
    const layoutBlock = await prisma.shopStorefrontBlock.findFirst({
      where: { ...scope, contentBlockId },
      select: { id: true },
    });
    await revalidateAfterLayoutChange({
      shopThemeId: themeId,
      shopPageId: shopPageId ?? null,
    });
    return { ok: true, blockId: layoutBlock?.id };
  }

  const codes = await listShopBlockCodes(shopId, themeId);
  const code = codes.find((c) => c.handle === blockType);
  if (!code) return { error: "Unknown block. Create it in the Code editor first." };

  const existingBuiltin = await prisma.shopStorefrontBlock.findFirst({
    where: { ...scope, blockType, contentBlockId: null },
  });
  if (existingBuiltin && !isMultiInstanceBlock(blockType)) {
    return { error: "That block is already on the page." };
  }

  const maxOrder = await prisma.shopStorefrontBlock.aggregate({
    where: scope,
    _max: { sortOrder: true },
  });

  try {
    const created = await prisma.shopStorefrontBlock.create({
      data: {
        shopId,
        shopThemeId: themeId,
        shopPageId: shopPageId ?? null,
        blockType,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
        visible: true,
      },
    });
    await revalidateAfterLayoutChange({
      shopThemeId: themeId,
      shopPageId: shopPageId ?? null,
    });
    return { ok: true, blockId: created.id };
  } catch {
    return { error: "Could not add block." };
  }
}

export async function removeStorefrontBlock(blockId: string): Promise<LayoutFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const block = await prisma.shopStorefrontBlock.findFirst({
    where: { id: blockId, shopId },
  });
  if (!block) return { error: "Block not found." };

  try {
    await prisma.shopStorefrontBlock.delete({ where: { id: blockId } });
    await revalidateAfterLayoutChange(block);
    return { ok: true };
  } catch {
    return { error: "Could not remove block." };
  }
}

export async function updateStorefrontBlockSettings(
  blockId: string,
  settings: Record<string, unknown>,
): Promise<LayoutFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const block = await prisma.shopStorefrontBlock.findFirst({
    where: { id: blockId, shopId },
  });
  if (!block) return { error: "Block not found." };

  try {
    await prisma.shopStorefrontBlock.update({
      where: { id: blockId },
      data: { settings: settings as Prisma.InputJsonValue },
    });
    await revalidateAfterLayoutChange(block);
    return { ok: true };
  } catch {
    return { error: "Could not save block settings." };
  }
}

export async function listAvailableContentBlocks(
  shopId: string,
  shopThemeId?: string,
  shopPageId?: string | null,
) {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  const inLayout = await prisma.shopStorefrontBlock.findMany({
    where: {
      shopId,
      ...(themeId ? layoutScopeWhere(themeId, shopPageId) : {}),
      contentBlockId: { not: null },
    },
    select: { contentBlockId: true },
  });
  const usedIds = inLayout
    .map((b) => b.contentBlockId)
    .filter((id): id is string => Boolean(id));

  return prisma.shopContentBlock.findMany({
    where: {
      shopId,
      id: usedIds.length > 0 ? { notIn: usedIds } : undefined,
    },
    orderBy: { sortOrder: "asc" },
    select: { id: true, title: true, kind: true },
  });
}

export type BuiltinBlockOption = StorefrontBlockType;

export async function listAvailableBuiltinBlocks(
  shopId: string,
  shopThemeId?: string,
  shopPageId?: string | null,
): Promise<BuiltinBlockOption[]> {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return [];

  if (shopPageId == null) {
    await ensureDefaultStorefrontLayout(shopId, themeId);
  }
  await ensureDefaultBlockCodes(shopId, themeId);
  const codes = await listShopBlockCodes(shopId, themeId);
  const featureBlocks = new Set(await getBuiltinBlocksForShop(shopId));
  const existing = await prisma.shopStorefrontBlock.findMany({
    where: { ...layoutScopeWhere(themeId, shopPageId), contentBlockId: null },
    select: { blockType: true },
  });
  const used = new Set(existing.map((b) => b.blockType));

  return codes
    .filter((code) => {
      if (code.handle === "content" || code.handle === "layout") return false;
      if (code.system && !featureBlocks.has(code.handle) && code.handle !== "rich-text") {
        if (["services", "staff", "booking", "plans", "calendar_subscribe"].includes(code.handle)) {
          return false;
        }
      }
      if (isMultiInstanceBlock(code.handle)) return true;
      return !used.has(code.handle);
    })
    .map((code) => code.handle);
}
