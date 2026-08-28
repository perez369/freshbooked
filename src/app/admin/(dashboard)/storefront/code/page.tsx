import { redirect } from "next/navigation";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { ensureActiveShopTheme } from "@/lib/shop-theme";

/** Redirect to the live theme's code editor. */
export default async function StorefrontCodeRedirectPage() {
  const { ctx } = await requireTenantAdminPage();
  const theme = await ensureActiveShopTheme(ctx.shop.id);
  redirect(`/admin/storefront/${theme.shopThemeId}/code`);
}
