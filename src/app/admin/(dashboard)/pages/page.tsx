import { AdminPagesPage } from "@/components/admin-pages";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { listShopPages } from "@/lib/shop-pages";
import { ensureActiveShopTheme } from "@/lib/shop-theme";

export default async function PagesAdminRoute() {
  const { ctx } = await requireTenantAdminPage();
  const [pages, theme] = await Promise.all([
    listShopPages(ctx.shop.id),
    ensureActiveShopTheme(ctx.shop.id),
  ]);

  return <AdminPagesPage pages={pages} activeThemeId={theme.shopThemeId} />;
}
