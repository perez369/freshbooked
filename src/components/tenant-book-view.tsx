import { StorefrontBlocksView } from "@/components/storefront-blocks-view";
import { getCustomerSession } from "@/lib/customer-auth";
import type { StorefrontBlockType } from "@/lib/storefront-blocks";
import { getStorefrontPreviewData } from "@/lib/storefront-preview-data";
import { getVisibleStorefrontLayout } from "@/lib/storefront-layout-db";
import { renderShopStorefrontBlocks } from "@/lib/storefront-liquid-server";
import {
  ensureDefaultShopMenus,
  listShopMenus,
  menusForTheme,
} from "@/lib/storefront-menus";
import { featuresFromShop } from "@/lib/shop-features";
import { prisma } from "@/lib/prisma";

export async function TenantBookView(props: {
  shopId: string;
  shopSlug: string;
  shopName: string;
  shopTagline: string | null;
  /** When set, renders blocks for this custom page instead of the homepage. */
  shopPageId?: string | null;
}) {
  const { shopId, shopSlug, shopName, shopTagline, shopPageId = null } = props;

  const customerSession = await getCustomerSession();
  const customerUserId =
    customerSession?.shopId === shopId ? customerSession.userId : null;
  const customerName =
    customerSession?.shopId === shopId ? customerSession.name : null;
  const customerEmail =
    customerSession?.shopId === shopId ? customerSession.email : null;

  const membership =
    customerUserId
      ? await prisma.shopCustomerMembership.findUnique({
          where: { shopId_userId: { shopId, userId: customerUserId } },
          select: { customerPhone: true },
        })
      : null;

  const [previewData, layoutBlocks, shopFeatures] = await Promise.all([
    getStorefrontPreviewData(
      shopId,
      { name: shopName, slug: shopSlug, tagline: shopTagline },
      {
        customerUserId,
        customerName,
        customerEmail,
        customerPhone: membership?.customerPhone ?? null,
      },
    ),
    getVisibleStorefrontLayout(shopId, undefined, shopPageId),
    prisma.shop.findUniqueOrThrow({
      where: { id: shopId },
      select: {
        featureScheduling: true,
        featureMemberships: true,
        featureEvents: true,
        featurePayments: true,
      },
    }),
  ]);

  await ensureDefaultShopMenus(shopId, featuresFromShop(shopFeatures));
  const menus = await listShopMenus(shopId);
  const { headerMenu, footerMenu } = menusForTheme(menus, previewData.theme);

  const blocks = layoutBlocks.map((block) => ({
    id: block.id,
    blockType: block.blockType as StorefrontBlockType,
    contentBlockId: block.contentBlockId,
    contentTitle: block.contentBlock?.title ?? null,
    sortOrder: block.sortOrder,
    visible: block.visible,
    settings: (block.settings as Record<string, unknown> | null) ?? null,
  }));

  const liquidRender = await renderShopStorefrontBlocks({
    shopId,
    data: previewData,
    blocks,
    headerMenu,
    footerMenu,
    theme: previewData.theme,
  });

  return (
    <StorefrontBlocksView
      blocks={blocks}
      data={previewData}
      pageSegments={liquidRender.pageSegments}
    />
  );
}
