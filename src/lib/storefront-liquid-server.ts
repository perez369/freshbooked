import {
  ensureDefaultBlockCodes,
  getThemeSharedCssSource,
  listShopBlockCodes,
} from "@/lib/storefront-block-code";
import { renderStorefrontBlocksLiquid } from "@/lib/storefront-block-liquid-render";
import type { MenuDto } from "@/lib/storefront-menus";
import type { StorefrontLayoutItem } from "@/lib/storefront-blocks";
import type { StorefrontPreviewData } from "@/lib/storefront-preview-data";
import type { ThemeSettings } from "@/lib/storefront-theme";

export async function renderShopStorefrontBlocks(params: {
  shopId: string;
  shopThemeId?: string;
  shopBaseUrl?: string;
  data: StorefrontPreviewData;
  blocks: StorefrontLayoutItem[];
  headerMenu: MenuDto | null;
  footerMenu: MenuDto | null;
  theme: ThemeSettings;
}) {
  await ensureDefaultBlockCodes(params.shopId, params.shopThemeId);
  const [blockCodes, sharedCssSource] = await Promise.all([
    listShopBlockCodes(params.shopId, params.shopThemeId),
    getThemeSharedCssSource(params.shopId, params.shopThemeId),
  ]);
  const render = await renderStorefrontBlocksLiquid({
    shopId: params.shopId,
    shopBaseUrl: params.shopBaseUrl ?? "/",
    data: params.data,
    blocks: params.blocks,
    headerMenu: params.headerMenu,
    footerMenu: params.footerMenu,
    theme: params.theme,
    blockCodes,
    sharedCssSource,
  });
  return { ...render, blockCodes };
}
