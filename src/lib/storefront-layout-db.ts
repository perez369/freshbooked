import { prisma } from "@/lib/prisma";
import { featuresFromShop } from "@/lib/shop-features";
import {
  defaultLayoutForFeatures,
  type StorefrontLayoutItem,
} from "@/lib/storefront-blocks";

export async function ensureDefaultStorefrontLayout(shopId: string) {
  const count = await prisma.shopStorefrontBlock.count({ where: { shopId } });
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
        blockType: "content",
        contentBlockId: block.id,
        sortOrder: order++,
        visible: block.visible,
      },
    });
  }
}

export async function addContentBlockToLayout(shopId: string, contentBlockId: string) {
  const maxOrder = await prisma.shopStorefrontBlock.aggregate({
    where: { shopId },
    _max: { sortOrder: true },
  });
  const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

  await prisma.shopStorefrontBlock.create({
    data: {
      shopId,
      blockType: "content",
      contentBlockId,
      sortOrder,
      visible: true,
    },
  });
}

export async function getStorefrontLayout(shopId: string): Promise<StorefrontLayoutItem[]> {
  await ensureDefaultStorefrontLayout(shopId);

  const blocks = await prisma.shopStorefrontBlock.findMany({
    where: { shopId },
    orderBy: { sortOrder: "asc" },
    include: {
      contentBlock: { select: { title: true } },
    },
  });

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

export async function getVisibleStorefrontLayout(shopId: string) {
  await ensureDefaultStorefrontLayout(shopId);

  return prisma.shopStorefrontBlock.findMany({
    where: { shopId, visible: true },
    orderBy: { sortOrder: "asc" },
    include: {
      contentBlock: true,
    },
  });
}
