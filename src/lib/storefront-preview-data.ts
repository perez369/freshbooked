import { todayYmd } from "@/lib/date-bounds";
import { prisma } from "@/lib/prisma";
import { parseServicesLayout, type ServicesLayout } from "@/lib/services-layout";
import {
  getServicesForShop,
  getStylistsForShop,
} from "@/lib/schedule-queries";
import { getShopThemeSettings } from "@/lib/shop-theme";
import { buildShopMediaLookup, resolveThemeMediaFields } from "@/lib/shop-media";
import { themePrimaryColor, type ThemeSettings } from "@/lib/storefront-theme";

export type StorefrontContentBlock = {
  title: string | null;
  body: string | null;
  requiredPlanId: string | null;
  requiredPlanName: string | null;
  locked: boolean;
};

export type StorefrontPlanPreview = {
  id: string;
  name: string;
  description: string | null;
  features: string | null;
  priceCents: number;
  interval: string;
};

export type StorefrontMember = {
  signedIn: boolean;
  customerName: string | null;
  customerEmail: string | null;
  customerPhone: string | null;
  subscribedPlanId: string | null;
  subscribedPlanName: string | null;
  accountHref: string;
  loginHref: string;
};

export type StorefrontPreviewData = {
  shopName: string;
  shopSlug: string;
  shopTagline: string | null;
  heroHeadline: string | null;
  heroSubtext: string | null;
  accentColor: string | null;
  theme: ThemeSettings;
  aboutText: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine: string | null;
  calendarBlockHeadline: string | null;
  calendarBlockBody: string | null;
  servicesLayout: ServicesLayout;
  services: Awaited<ReturnType<typeof getServicesForShop>>;
  stylists: Awaited<ReturnType<typeof getStylistsForShop>>;
  contentById: Record<string, StorefrontContentBlock>;
  plans: StorefrontPlanPreview[];
  member: StorefrontMember;
  defaultDateYmd: string;
};

export async function getStorefrontPreviewData(
  shopId: string,
  shop: { name: string; slug: string; tagline: string | null },
  options?: {
    customerUserId?: string | null;
    customerName?: string | null;
    customerEmail?: string | null;
    customerPhone?: string | null;
    /** Admin editor uses draft; live site uses published. */
    themeMode?: "draft" | "published";
  },
): Promise<StorefrontPreviewData> {
  const customerUserId = options?.customerUserId ?? null;
  const customerName = options?.customerName ?? null;
  const customerEmail = options?.customerEmail ?? null;
  const customerPhone = options?.customerPhone ?? null;
  const themeMode = options?.themeMode ?? "published";

  const [services, stylists, settings, contentBlocks, plans, subscription, themeRaw, mediaLookup] =
    await Promise.all([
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
          calendarBlockHeadline: true,
          calendarBlockBody: true,
          servicesLayout: true,
          timezone: true,
        },
      }),
      prisma.shopContentBlock.findMany({
        where: { shopId },
        select: {
          id: true,
          title: true,
          body: true,
          requiredPlanId: true,
          requiredPlan: { select: { id: true, name: true } },
        },
      }),
      prisma.contentPlan.findMany({
        where: { shopId, active: true },
        orderBy: { sortOrder: "asc" },
        select: {
          id: true,
          name: true,
          description: true,
          features: true,
          priceCents: true,
          interval: true,
        },
      }),
      customerUserId
        ? prisma.contentSubscription.findFirst({
            where: { shopId, userId: customerUserId, status: { in: ["active", "past_due"] } },
            include: { plan: { select: { id: true, name: true } } },
          })
        : Promise.resolve(null),
      getShopThemeSettings(shopId, themeMode),
      buildShopMediaLookup(shopId),
    ]);

  const theme = resolveThemeMediaFields(themeRaw, mediaLookup);

  const subscribedPlanId = subscription?.plan.id ?? null;

  const contentById: Record<string, StorefrontContentBlock> = {};
  for (const block of contentBlocks) {
    const locked = Boolean(
      block.requiredPlanId && block.requiredPlanId !== subscribedPlanId,
    );
    contentById[block.id] = {
      title: block.title,
      body: locked ? null : block.body,
      requiredPlanId: block.requiredPlanId,
      requiredPlanName: block.requiredPlan?.name ?? null,
      locked,
    };
  }

  const accentColor = themePrimaryColor(theme);

  return {
    shopName: shop.name,
    shopSlug: shop.slug,
    shopTagline: shop.tagline,
    heroHeadline: settings?.heroHeadline ?? null,
    heroSubtext: settings?.heroSubtext ?? null,
    accentColor,
    theme: {
      ...theme,
      colors: {
        ...theme.colors,
        accentColor: accentColor ?? theme.colors.accentColor,
        primary: accentColor ?? theme.colors.primary,
      },
    },
    aboutText: settings?.aboutText ?? null,
    contactEmail: settings?.contactEmail ?? null,
    contactPhone: settings?.contactPhone ?? null,
    addressLine: settings?.addressLine ?? null,
    calendarBlockHeadline: settings?.calendarBlockHeadline ?? null,
    calendarBlockBody: settings?.calendarBlockBody ?? null,
    servicesLayout: parseServicesLayout(settings?.servicesLayout),
    services,
    stylists,
    contentById,
    plans,
    member: {
      signedIn: Boolean(customerUserId),
      customerName: customerUserId ? customerName : null,
      customerEmail: customerUserId ? customerEmail : null,
      customerPhone: customerUserId ? customerPhone : null,
      subscribedPlanId,
      subscribedPlanName: subscription?.plan.name ?? null,
      accountHref: "/account",
      loginHref: "/account/login",
    },
    defaultDateYmd: todayYmd(settings?.timezone),
  };
}
