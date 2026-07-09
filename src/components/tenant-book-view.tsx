import { StorefrontBlocksView } from "@/components/storefront-blocks-view";
import type { StorefrontBlockType } from "@/lib/storefront-blocks";
import { getStorefrontPreviewData } from "@/lib/storefront-preview-data";
import { getVisibleStorefrontLayout } from "@/lib/storefront-layout-db";

export async function TenantBookView(props: {
  shopId: string;
  shopSlug: string;
  shopName: string;
  shopTagline: string | null;
}) {
  const { shopId, shopSlug, shopName, shopTagline } = props;

  const [previewData, layoutBlocks] = await Promise.all([
    getStorefrontPreviewData(shopId, { name: shopName, slug: shopSlug, tagline: shopTagline }),
    getVisibleStorefrontLayout(shopId),
  ]);

  const blocks = layoutBlocks.map((block) => ({
    id: block.id,
    blockType: block.blockType as StorefrontBlockType,
    contentBlockId: block.contentBlockId,
    contentTitle: block.contentBlock?.title ?? null,
    sortOrder: block.sortOrder,
    visible: block.visible,
  }));

  return <StorefrontBlocksView blocks={blocks} data={previewData} />;
}
