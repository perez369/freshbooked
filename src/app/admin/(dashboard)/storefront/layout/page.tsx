import { AdminStorefrontLayoutPage } from "@/components/admin-storefront-layout";
import {
  getStorefrontLayoutForAdmin,
  listAvailableBuiltinBlocks,
  listAvailableContentBlocks,
} from "@/app/actions/storefront-layout";
import { getStorefrontPreviewData } from "@/lib/storefront-preview-data";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";
import { parseServicesLayout } from "@/lib/services-layout";

export default async function StorefrontLayoutPage() {
  const { ctx } = await requireTenantAdminPage();
  const isContentCreator = isContentCreatorMerchant(ctx.shop.merchantType);

  const [layout, availableBuiltin, availableContent, previewData, shopSettings, contentRows, plans] =
    await Promise.all([
      getStorefrontLayoutForAdmin(ctx.shop.id),
      listAvailableBuiltinBlocks(ctx.shop.id),
      listAvailableContentBlocks(ctx.shop.id),
      getStorefrontPreviewData(ctx.shop.id, {
        name: ctx.shop.name,
        slug: ctx.shop.slug,
        tagline: ctx.shop.tagline,
      }),
      prisma.shop.findUniqueOrThrow({
        where: { id: ctx.shop.id },
        select: {
          tagline: true,
          accentColor: true,
          heroHeadline: true,
          heroSubtext: true,
          aboutText: true,
          contactEmail: true,
          contactPhone: true,
          addressLine: true,
          calendarBlockHeadline: true,
          calendarBlockBody: true,
          calendarPageHeadline: true,
          calendarPageBody: true,
          servicesLayout: true,
        },
      }),
      prisma.shopContentBlock.findMany({
        where: { shopId: ctx.shop.id },
        select: {
          id: true,
          kind: true,
          title: true,
          body: true,
          visible: true,
          requiredPlanId: true,
        },
      }),
      isContentCreator
        ? prisma.contentPlan.findMany({
            where: { shopId: ctx.shop.id, active: true },
            orderBy: { sortOrder: "asc" },
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
    ]);

  const contentBlocks = Object.fromEntries(contentRows.map((b) => [b.id, b]));

  return (
    <AdminStorefrontLayoutPage
      layout={layout}
      availableBuiltin={availableBuiltin}
      availableContent={availableContent}
      previewData={previewData}
      shopSettings={{
        ...shopSettings,
        servicesLayout: parseServicesLayout(shopSettings.servicesLayout),
      }}
      contentBlocks={contentBlocks}
      plans={plans}
      isContentCreator={isContentCreator}
    />
  );
}
