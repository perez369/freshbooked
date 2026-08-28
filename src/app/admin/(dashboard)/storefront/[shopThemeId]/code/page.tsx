import { AdminStorefrontCodePage } from "@/components/admin-storefront-code-page";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { getShopThemeById } from "@/lib/shop-theme";
import {
  ensureDefaultBlockCodes,
  getThemeSharedCssSource,
  listShopBlockCodes,
} from "@/lib/storefront-block-code";
import { notFound } from "next/navigation";

export default async function ThemeCodePage({
  params,
}: {
  params: Promise<{ shopThemeId: string }>;
}) {
  const { shopThemeId } = await params;
  const { ctx } = await requireTenantAdminPage();
  const theme = await getShopThemeById(ctx.shop.id, shopThemeId);
  if (!theme) notFound();

  await ensureDefaultBlockCodes(ctx.shop.id, shopThemeId);
  const [blockCodes, sharedCssSource] = await Promise.all([
    listShopBlockCodes(ctx.shop.id, shopThemeId),
    getThemeSharedCssSource(ctx.shop.id, shopThemeId),
  ]);

  return (
    <AdminStorefrontCodePage
      shopThemeId={shopThemeId}
      themeName={theme.name}
      blockCodes={blockCodes}
      sharedCssSource={sharedCssSource}
    />
  );
}
