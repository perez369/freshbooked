import { AdminStorefrontHubPage } from "@/components/admin-storefront-hub";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { listShopPages } from "@/lib/shop-pages";
import { listShopThemes } from "@/lib/shop-theme";

export default async function StorefrontHubRoutePage() {
  const { ctx } = await requireTenantAdminPage();
  const [themes, pages] = await Promise.all([
    listShopThemes(ctx.shop.id),
    listShopPages(ctx.shop.id),
  ]);
  const activeTheme = themes.find((theme) => theme.isActive) ?? null;

  return (
    <AdminStorefrontHubPage activeTheme={activeTheme} pageCount={pages.length} />
  );
}
