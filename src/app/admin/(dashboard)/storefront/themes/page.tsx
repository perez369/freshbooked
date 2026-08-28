import { AdminStorefrontThemesPage } from "@/components/admin-storefront-themes";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { listShopThemes } from "@/lib/shop-theme";

export default async function StorefrontThemesRoutePage() {
  const { ctx } = await requireTenantAdminPage();
  const themes = await listShopThemes(ctx.shop.id);
  return <AdminStorefrontThemesPage themes={themes} />;
}
