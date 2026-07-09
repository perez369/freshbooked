import { todayYmd } from "@/lib/date-bounds";
import { prisma } from "@/lib/prisma";
import { parseServicesLayout, type ServicesLayout } from "@/lib/services-layout";
import {
  getServicesForShop,
  getStylistsForShop,
} from "@/lib/schedule-queries";

export type StorefrontContentBlock = {
  title: string | null;
  body: string;
};

export type StorefrontPreviewData = {
  shopName: string;
  shopSlug: string;
  shopTagline: string | null;
  heroHeadline: string | null;
  heroSubtext: string | null;
  accentColor: string | null;
  aboutText: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine: string | null;
  servicesLayout: ServicesLayout;
  services: Awaited<ReturnType<typeof getServicesForShop>>;
  stylists: Awaited<ReturnType<typeof getStylistsForShop>>;
  contentById: Record<string, StorefrontContentBlock>;
  defaultDateYmd: string;
};

export async function getStorefrontPreviewData(
  shopId: string,
  shop: { name: string; slug: string; tagline: string | null },
): Promise<StorefrontPreviewData> {
  const [services, stylists, settings, contentBlocks] = await Promise.all([
    getServicesForShop(shopId),
    getStylistsForShop(shopId),
    prisma.shop.findUnique({
      where: { id: shopId },
      select: {
        heroHeadline: true,
        heroSubtext: true,
        accentColor: true,
        aboutText: true,
        contactEmail: true,
        contactPhone: true,
        addressLine: true,
        servicesLayout: true,
      },
    }),
    prisma.shopContentBlock.findMany({
      where: { shopId },
      select: { id: true, title: true, body: true },
    }),
  ]);

  const contentById: Record<string, StorefrontContentBlock> = {};
  for (const block of contentBlocks) {
    contentById[block.id] = { title: block.title, body: block.body };
  }

  return {
    shopName: shop.name,
    shopSlug: shop.slug,
    shopTagline: shop.tagline,
    heroHeadline: settings?.heroHeadline ?? null,
    heroSubtext: settings?.heroSubtext ?? null,
    accentColor: settings?.accentColor ?? null,
    aboutText: settings?.aboutText ?? null,
    contactEmail: settings?.contactEmail ?? null,
    contactPhone: settings?.contactPhone ?? null,
    addressLine: settings?.addressLine ?? null,
    servicesLayout: parseServicesLayout(settings?.servicesLayout),
    services,
    stylists,
    contentById,
    defaultDateYmd: todayYmd(),
  };
}
