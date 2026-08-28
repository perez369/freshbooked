import { prisma } from "@/lib/prisma";
import { featuresFromShop } from "@/lib/shop-features";
import {
  defaultLayoutForFeatures,
  type StorefrontLayoutItem,
} from "@/lib/storefront-blocks";
import { ensureActiveShopTheme } from "@/lib/shop-theme";
import { layoutScopeWhere } from "@/lib/storefront-layout-scope";

async function resolveThemeId(shopId: string, shopThemeId?: string) {
  if (shopThemeId) {
    const row = await prisma.shopTheme.findFirst({
      where: { id: shopThemeId, shopId },
      select: { id: true },
    });
    if (!row) return null;
    return row.id;
  }
  return (await ensureActiveShopTheme(shopId)).shopThemeId;
}

export async function ensureDefaultStorefrontLayout(
  shopId: string,
  shopThemeId?: string,
) {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return;

  const scope = layoutScopeWhere(themeId, null);
  const count = await prisma.shopStorefrontBlock.count({ where: scope });
  if (count > 0) return;

  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      featureScheduling: true,
      featureMemberships: true,
      featureEvents: true,
      featurePayments: true,
    },
  });

  const features = shop
    ? featuresFromShop(shop)
    : { scheduling: true, memberships: false, events: false, payments: false };
  const defaultLayout = defaultLayoutForFeatures(features);

  await prisma.shopStorefrontBlock.createMany({
    data: defaultLayout.map((blockType, index) => ({
      shopId,
      shopThemeId: themeId,
      shopPageId: null,
      blockType,
      sortOrder: index,
      visible: true,
    })),
  });

  const contentBlocks = await prisma.shopContentBlock.findMany({
    where: { shopId },
    orderBy: { sortOrder: "asc" },
    select: { id: true, visible: true },
  });

  let order = defaultLayout.length;
  for (const block of contentBlocks) {
    await prisma.shopStorefrontBlock.create({
      data: {
        shopId,
        shopThemeId: themeId,
        shopPageId: null,
        blockType: "content",
        contentBlockId: block.id,
        sortOrder: order++,
        visible: block.visible,
      },
    });
  }
}

export async function addContentBlockToLayout(
  shopId: string,
  contentBlockId: string,
  shopThemeId?: string,
  shopPageId?: string | null,
) {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return;

  const scope = layoutScopeWhere(themeId, shopPageId);
  const maxOrder = await prisma.shopStorefrontBlock.aggregate({
    where: scope,
    _max: { sortOrder: true },
  });
  const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

  await prisma.shopStorefrontBlock.create({
    data: {
      shopId,
      shopThemeId: themeId,
      shopPageId: shopPageId ?? null,
      blockType: "content",
      contentBlockId,
      sortOrder,
      visible: true,
    },
  });
}

function mapLayoutRows(
  blocks: Array<{
    id: string;
    blockType: string;
    contentBlockId: string | null;
    sortOrder: number;
    visible: boolean;
    settings: unknown;
    contentBlock: { title: string | null } | null;
  }>,
): StorefrontLayoutItem[] {
  return blocks.map((b) => {
    const blockType =
      b.blockType === "booking_wizard"
        ? ("booking" as StorefrontLayoutItem["blockType"])
        : (b.blockType as StorefrontLayoutItem["blockType"]);
    const settings =
      b.blockType === "booking_wizard"
        ? ({ bookingStyle: "wizard" } as Record<string, unknown>)
        : ((b.settings as Record<string, unknown> | null) ?? null);

    return {
      id: b.id,
      blockType,
      contentBlockId: b.contentBlockId,
      contentTitle: b.contentBlock?.title ?? null,
      sortOrder: b.sortOrder,
      visible: b.visible,
      settings,
    };
  });
}

export async function getStorefrontLayout(
  shopId: string,
  shopThemeId?: string,
  shopPageId?: string | null,
): Promise<StorefrontLayoutItem[]> {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return [];

  if (shopPageId == null) {
    await ensureDefaultStorefrontLayout(shopId, themeId);
  }

  const blocks = await prisma.shopStorefrontBlock.findMany({
    where: layoutScopeWhere(themeId, shopPageId),
    orderBy: { sortOrder: "asc" },
    include: {
      contentBlock: { select: { title: true } },
    },
  });

  return mapLayoutRows(blocks);
}

export async function getVisibleStorefrontLayout(
  shopId: string,
  shopThemeId?: string,
  shopPageId?: string | null,
) {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return [];

  if (shopPageId == null) {
    await ensureDefaultStorefrontLayout(shopId, themeId);
  }

  return prisma.shopStorefrontBlock.findMany({
    where: { ...layoutScopeWhere(themeId, shopPageId), visible: true },
    orderBy: { sortOrder: "asc" },
    include: {
      contentBlock: true,
    },
  });
}
