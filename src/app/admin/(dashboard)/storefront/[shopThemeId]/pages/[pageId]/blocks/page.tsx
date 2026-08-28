import { AdminStorefrontLayoutPage } from "@/components/admin-storefront-layout";
import {
  getStorefrontLayoutForAdmin,
  listAvailableBuiltinBlocks,
  listAvailableContentBlocks,
} from "@/app/actions/storefront-layout";
import { getStorefrontPreviewData } from "@/lib/storefront-preview-data";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";
import { parseServicesLayout } from "@/lib/services-layout";
import { listShopMediaAssets } from "@/lib/shop-media";
import { getShopPageById } from "@/lib/shop-pages";
import { getShopThemeById } from "@/lib/shop-theme";
import { buildShopMediaLookup, resolveThemeMediaFields } from "@/lib/shop-media";
import {
  ensureDefaultShopMenus,
  listShopMenus,
  menusForTheme,
} from "@/lib/storefront-menus";
import { renderShopStorefrontBlocks } from "@/lib/storefront-liquid-server";
import {
  ensureDefaultBlockCodes,
  listShopBlockCodes,
} from "@/lib/storefront-block-code";
import { listShopPages } from "@/lib/shop-pages";
import { notFound } from "next/navigation";

export default async function ThemePageBlocksRoute({
  params,
}: {
  params: Promise<{ shopThemeId: string; pageId: string }>;
}) {
  const { shopThemeId, pageId } = await params;
  const { ctx } = await requireTenantAdminPage();
  const hasMemberships = ctx.shop.features.memberships;

  const [theme, page] = await Promise.all([
    getShopThemeById(ctx.shop.id, shopThemeId),
    getShopPageById(ctx.shop.id, pageId),
  ]);
  if (!theme || !page) notFound();

  await ensureDefaultShopMenus(ctx.shop.id, ctx.shop.features);
  await ensureDefaultBlockCodes(ctx.shop.id, shopThemeId);

  const [
    layout,
    availableBuiltin,
    availableContent,
    previewData,
    shopSettings,
    contentRows,
    plans,
    mediaAssets,
    menus,
    blockCodes,
    shopPages,
  ] = await Promise.all([
    getStorefrontLayoutForAdmin(ctx.shop.id, shopThemeId, pageId),
    listAvailableBuiltinBlocks(ctx.shop.id, shopThemeId, pageId),
    listAvailableContentBlocks(ctx.shop.id, shopThemeId, pageId),
    getStorefrontPreviewData(
      ctx.shop.id,
      {
        name: ctx.shop.name,
        slug: ctx.shop.slug,
        tagline: ctx.shop.tagline,
      },
      { themeMode: "draft" },
    ),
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
    hasMemberships
      ? prisma.contentPlan.findMany({
          where: { shopId: ctx.shop.id, active: true },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true },
        })
      : Promise.resolve([]),
    listShopMediaAssets(ctx.shop.id),
    listShopMenus(ctx.shop.id),
    listShopBlockCodes(ctx.shop.id, shopThemeId),
    listShopPages(ctx.shop.id),
  ]);

  const contentBlocks = Object.fromEntries(contentRows.map((b) => [b.id, b]));
  const mediaLookup = await buildShopMediaLookup(ctx.shop.id);
  const resolvedDraft = resolveThemeMediaFields(theme.draftSettings, mediaLookup);
  const { headerMenu, footerMenu } = menusForTheme(menus, theme.draftSettings);
  const previewDataWithDraft = { ...previewData, theme: resolvedDraft };
  const liquidRender = await renderShopStorefrontBlocks({
    shopId: ctx.shop.id,
    shopThemeId,
    data: previewDataWithDraft,
    blocks: layout,
    headerMenu,
    footerMenu,
    theme: theme.draftSettings,
  });

  return (
    <AdminStorefrontLayoutPage
      shopThemeId={shopThemeId}
      shopPageId={pageId}
      pageTitle={page.title}
      backHref="/admin/pages"
      backLabel="Back to pages"
      layout={layout}
      availableBuiltin={availableBuiltin}
      availableContent={availableContent}
      previewData={previewDataWithDraft}
      shopSettings={{
        ...shopSettings,
        servicesLayout: parseServicesLayout(shopSettings.servicesLayout),
      }}
      contentBlocks={contentBlocks}
      plans={plans}
      isContentCreator={hasMemberships}
      theme={theme}
      mediaAssets={mediaAssets}
      menus={menus}
      shopPages={shopPages}
      blockCodes={blockCodes}
      liquidRender={liquidRender}
    />
  );
}
