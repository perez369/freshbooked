import { AdminStorefrontLayoutPage } from "@/components/admin-storefront-layout";
import {
  getStorefrontLayoutForAdmin,
  listAvailableBuiltinBlocks,
  listAvailableContentBlocks,
} from "@/app/actions/storefront-layout";
import { getStorefrontPreviewData } from "@/lib/storefront-preview-data";
import { requireTenantAdminPage } from "@/lib/owner-page";

export default async function StorefrontLayoutPage() {
  const { ctx } = await requireTenantAdminPage();

  const [layout, availableBuiltin, availableContent, previewData] = await Promise.all([
    getStorefrontLayoutForAdmin(ctx.shop.id),
    listAvailableBuiltinBlocks(ctx.shop.id),
    listAvailableContentBlocks(ctx.shop.id),
    getStorefrontPreviewData(ctx.shop.id, {
      name: ctx.shop.name,
      slug: ctx.shop.slug,
      tagline: ctx.shop.tagline,
    }),
  ]);

  return (
    <AdminStorefrontLayoutPage
      layout={layout}
      availableBuiltin={availableBuiltin}
      availableContent={availableContent}
      previewData={previewData}
    />
  );
}
