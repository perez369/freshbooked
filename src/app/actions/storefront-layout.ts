"use server";

import { revalidatePath } from "next/cache";
import type { Prisma } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  builtinBlocksForFeatures,
  isStorefrontBlockType,
  type StorefrontBlockType,
} from "@/lib/storefront-blocks";
import { featuresFromShop } from "@/lib/shop-features";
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

function revalidateLayoutPaths() {
  revalidatePath("/");
  revalidatePath("/admin/storefront");
  revalidatePath("/admin/storefront/layout");
}

export async function getStorefrontLayoutForAdmin(shopId: string) {
  return getStorefrontLayout(shopId);
}

export async function saveStorefrontLayoutOrder(
  orderedIds: string[],
): Promise<LayoutFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  if (orderedIds.length === 0) return { error: "Layout cannot be empty." };

  const blocks = await prisma.shopStorefrontBlock.findMany({
    where: { shopId },
    select: { id: true },
  });
  const validIds = new Set(blocks.map((b) => b.id));

  if (orderedIds.length !== blocks.length) {
    return { error: "Invalid layout order." };
  }
  for (const id of orderedIds) {
    if (!validIds.has(id)) return { error: "Invalid layout order." };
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
    revalidateLayoutPaths();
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
    revalidateLayoutPaths();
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
): Promise<LayoutFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  if (!isStorefrontBlockType(blockType)) return { error: "Invalid block type." };

  await ensureDefaultStorefrontLayout(shopId);

  if (blockType === "content") {
    if (!contentBlockId) return { error: "Select a content block." };
    const content = await prisma.shopContentBlock.findFirst({
      where: { id: contentBlockId, shopId },
    });
    if (!content) return { error: "Content block not found." };

    const existing = await prisma.shopStorefrontBlock.findFirst({
      where: { shopId, contentBlockId },
    });
    if (existing) return { error: "That content block is already on the page." };

    await addContentBlockToLayout(shopId, contentBlockId);
    const layoutBlock = await prisma.shopStorefrontBlock.findFirst({
      where: { shopId, contentBlockId },
      select: { id: true },
    });
    revalidateLayoutPaths();
    return { ok: true, blockId: layoutBlock?.id };
  }

  if (!(await getBuiltinBlocksForShop(shopId)).includes(blockType as StorefrontBlockType)) {
    return { error: "Invalid block type." };
  }

  const existingBuiltin = await prisma.shopStorefrontBlock.findFirst({
    where: { shopId, blockType, contentBlockId: null },
  });
  if (existingBuiltin) return { error: "That block is already on the page." };

  const maxOrder = await prisma.shopStorefrontBlock.aggregate({
    where: { shopId },
    _max: { sortOrder: true },
  });

  try {
    const created = await prisma.shopStorefrontBlock.create({
      data: {
        shopId,
        blockType,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
        visible: true,
      },
    });
    revalidateLayoutPaths();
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
    revalidateLayoutPaths();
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
    revalidateLayoutPaths();
    return { ok: true };
  } catch {
    return { error: "Could not save block settings." };
  }
}

export async function listAvailableContentBlocks(shopId: string) {
  const inLayout = await prisma.shopStorefrontBlock.findMany({
    where: { shopId, contentBlockId: { not: null } },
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

export async function listAvailableBuiltinBlocks(shopId: string): Promise<BuiltinBlockOption[]> {
  await ensureDefaultStorefrontLayout(shopId);
  const allowed = await getBuiltinBlocksForShop(shopId);
  const existing = await prisma.shopStorefrontBlock.findMany({
    where: { shopId, contentBlockId: null },
    select: { blockType: true },
  });
  const used = new Set(existing.map((b) => b.blockType));
  return allowed.filter((t) => !used.has(t));
}
