import { prisma } from "@/lib/prisma";
import type { Prisma } from "@prisma/client";
import {
  CLASSIC_THEME_SLUG,
  parseThemeSettings,
  themeSettingsEqual,
  themePrimaryColor,
  type ThemeSettings,
} from "@/lib/storefront-theme";
import { classicThemeSettingsFromAccent } from "@/lib/storefront-classic-theme-settings";
import { defaultBlockCodeRows } from "@/lib/storefront-block-code-defaults";
import { featuresFromShop } from "@/lib/shop-features";
import { defaultLayoutForFeatures } from "@/lib/storefront-blocks";
import { sanitizeCssSource } from "@/lib/storefront-theme-styles";

function themeSettingsJson(settings: ThemeSettings): Prisma.InputJsonValue {
  return JSON.parse(JSON.stringify(settings)) as Prisma.InputJsonValue;
}

export type ShopThemeState = {
  shopThemeId: string;
  themeSlug: string;
  themeName: string;
  /** Install display name (renamable). */
  name: string;
  /** Avoid prop name `draft` — it is dropped crossing the RSC client boundary. */
  draftSettings: ThemeSettings;
  publishedSettings: ThemeSettings;
  hasUnpublishedChanges: boolean;
  publishedAt: Date | null;
  isActive: boolean;
};

export type ShopThemeListItem = {
  id: string;
  name: string;
  themeSlug: string;
  themeName: string;
  isActive: boolean;
  hasUnpublishedChanges: boolean;
  publishedAt: Date | null;
  updatedAt: Date;
  previewPrimary: string;
  previewBackground: string;
};

async function ensureClassicThemeCatalog() {
  return prisma.theme.upsert({
    where: { slug: CLASSIC_THEME_SLUG },
    update: {
      name: "Classic",
      description:
        "Clean default storefront with sections, accent color, logo, and fonts.",
      active: true,
    },
    create: {
      id: "theme_classic",
      slug: CLASSIC_THEME_SLUG,
      name: "Classic",
      description:
        "Clean default storefront with sections, accent color, logo, and fonts.",
      version: 1,
      active: true,
    },
  });
}

function settingsFromShopAccent(accentColor: string | null): ThemeSettings {
  return classicThemeSettingsFromAccent(accentColor);
}

const themeInclude = {
  theme: { select: { slug: true, name: true } },
} as const;

function shopThemeToState(row: {
  id: string;
  name: string;
  isActive: boolean;
  draftSettings: unknown;
  publishedSettings: unknown;
  publishedAt: Date | null;
  theme: { slug: string; name: string };
}): ShopThemeState {
  const draft = parseThemeSettings(row.draftSettings);
  const published = parseThemeSettings(row.publishedSettings);
  return {
    shopThemeId: row.id,
    themeSlug: row.theme.slug,
    themeName: row.theme.name,
    name: row.name,
    draftSettings: draft,
    publishedSettings: published,
    hasUnpublishedChanges: !themeSettingsEqual(draft, published),
    publishedAt: row.publishedAt,
    isActive: row.isActive,
  };
}

export async function seedThemeAssets(shopId: string, shopThemeId: string) {
  const existingCodes = await prisma.shopStorefrontBlockCode.count({
    where: { shopThemeId },
  });
  if (existingCodes === 0) {
    await prisma.shopStorefrontBlockCode.createMany({
      data: defaultBlockCodeRows(shopId, shopThemeId),
    });
  }

  const existingBlocks = await prisma.shopStorefrontBlock.count({
    where: { shopThemeId, shopPageId: null },
  });
  if (existingBlocks > 0) return;

  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: {
      featureScheduling: true,
      featureMemberships: true,
      featureEvents: true,
      featurePayments: true,
    },
  });
  const features = shop
    ? featuresFromShop(shop)
    : { scheduling: true, memberships: false, events: false, payments: false };
  const defaultLayout = defaultLayoutForFeatures(features);

  await prisma.shopStorefrontBlock.createMany({
    data: defaultLayout.map((blockType, index) => ({
      shopId,
      shopThemeId,
      shopPageId: null,
      blockType,
      sortOrder: index,
      visible: true,
    })),
  });

  const contentBlocks = await prisma.shopContentBlock.findMany({
    where: { shopId },
    orderBy: { sortOrder: "asc" },
    select: { id: true, visible: true },
  });

  let order = defaultLayout.length;
  for (const block of contentBlocks) {
    await prisma.shopStorefrontBlock.create({
      data: {
        shopId,
        shopThemeId,
        shopPageId: null,
        blockType: "content",
        contentBlockId: block.id,
        sortOrder: order++,
        visible: block.visible,
      },
    });
  }
}

/** Ensure the shop has an active Classic theme install (seeded from current accent). */
export async function ensureActiveShopTheme(shopId: string): Promise<ShopThemeState> {
  const classic = await ensureClassicThemeCatalog();

  const existingActive = await prisma.shopTheme.findFirst({
    where: { shopId, isActive: true },
    include: themeInclude,
  });

  if (existingActive) {
    await seedThemeAssets(shopId, existingActive.id);
    return shopThemeToState(existingActive);
  }

  const shop = await prisma.shop.findUniqueOrThrow({
    where: { id: shopId },
    select: { accentColor: true },
  });
  const seeded = settingsFromShopAccent(shop.accentColor);

  const existingClassic = await prisma.shopTheme.findFirst({
    where: { shopId, themeId: classic.id },
    include: themeInclude,
    orderBy: { createdAt: "asc" },
  });

  if (existingClassic) {
    const row = await prisma.shopTheme.update({
      where: { id: existingClassic.id },
      data: { isActive: true },
      include: themeInclude,
    });
    await seedThemeAssets(shopId, row.id);
    return shopThemeToState(row);
  }

  const row = await prisma.shopTheme.create({
    data: {
      shopId,
      themeId: classic.id,
      name: classic.name,
      draftSettings: themeSettingsJson(seeded),
      publishedSettings: themeSettingsJson(seeded),
      publishedAt: new Date(),
      isActive: true,
    },
    include: themeInclude,
  });

  await seedThemeAssets(shopId, row.id);
  return shopThemeToState(row);
}

export async function getShopThemeById(
  shopId: string,
  shopThemeId: string,
): Promise<ShopThemeState | null> {
  const row = await prisma.shopTheme.findFirst({
    where: { id: shopThemeId, shopId },
    include: themeInclude,
  });
  if (!row) return null;
  await seedThemeAssets(shopId, row.id);
  return shopThemeToState(row);
}

export async function listShopThemes(shopId: string): Promise<ShopThemeListItem[]> {
  await ensureActiveShopTheme(shopId);
  const rows = await prisma.shopTheme.findMany({
    where: { shopId },
    include: themeInclude,
    orderBy: [{ isActive: "desc" }, { updatedAt: "desc" }],
  });

  return rows.map((row) => {
    const draft = parseThemeSettings(row.draftSettings);
    const published = parseThemeSettings(row.publishedSettings);
    return {
      id: row.id,
      name: row.name,
      themeSlug: row.theme.slug,
      themeName: row.theme.name,
      isActive: row.isActive,
      hasUnpublishedChanges: !themeSettingsEqual(draft, published),
      publishedAt: row.publishedAt,
      updatedAt: row.updatedAt,
      previewPrimary: draft.colors.primary,
      previewBackground: draft.colors.background,
    };
  });
}

export async function getShopThemeSettings(
  shopId: string,
  mode: "draft" | "published",
): Promise<ThemeSettings> {
  const state = await ensureActiveShopTheme(shopId);
  return mode === "draft" ? state.draftSettings : state.publishedSettings;
}

export async function saveShopThemeDraft(
  shopId: string,
  next: ThemeSettings,
  shopThemeId?: string,
): Promise<ShopThemeState> {
  const state = shopThemeId
    ? await getShopThemeById(shopId, shopThemeId)
    : await ensureActiveShopTheme(shopId);
  if (!state) throw new Error("Theme not found.");

  const updated = await prisma.shopTheme.update({
    where: { id: state.shopThemeId },
    data: {
      draftSettings: themeSettingsJson(next),
    },
    include: themeInclude,
  });
  return shopThemeToState(updated);
}

/** Publish draft settings for a theme. Optionally make it the live storefront theme. */
export async function publishShopTheme(
  shopId: string,
  opts?: { shopThemeId?: string; makeActive?: boolean },
): Promise<ShopThemeState> {
  const state = opts?.shopThemeId
    ? await getShopThemeById(shopId, opts.shopThemeId)
    : await ensureActiveShopTheme(shopId);
  if (!state) throw new Error("Theme not found.");

  const makeActive = opts?.makeActive ?? false;

  const updated = await prisma.$transaction(async (tx) => {
    if (makeActive) {
      await tx.shopTheme.updateMany({
        where: { shopId, isActive: true },
        data: { isActive: false },
      });
    }

    return tx.shopTheme.update({
      where: { id: state.shopThemeId },
      data: {
        publishedSettings: themeSettingsJson(state.draftSettings),
        publishedAt: new Date(),
        ...(makeActive ? { isActive: true } : {}),
      },
      include: themeInclude,
    });
  });

  if (makeActive || updated.isActive) {
    await prisma.shop.update({
      where: { id: shopId },
      data: {
        accentColor: themePrimaryColor(state.draftSettings) || null,
      },
    });
  }

  return shopThemeToState(updated);
}

export async function discardShopThemeDraft(
  shopId: string,
  shopThemeId?: string,
): Promise<ShopThemeState> {
  const state = shopThemeId
    ? await getShopThemeById(shopId, shopThemeId)
    : await ensureActiveShopTheme(shopId);
  if (!state) throw new Error("Theme not found.");

  const updated = await prisma.shopTheme.update({
    where: { id: state.shopThemeId },
    data: {
      draftSettings: themeSettingsJson(state.publishedSettings),
    },
    include: themeInclude,
  });
  return shopThemeToState(updated);
}

export async function renameShopTheme(
  shopId: string,
  shopThemeId: string,
  name: string,
): Promise<{ error?: string; theme?: ShopThemeState }> {
  const trimmed = name.trim().slice(0, 80);
  if (!trimmed) return { error: "Name is required." };

  const existing = await prisma.shopTheme.findFirst({
    where: { id: shopThemeId, shopId },
  });
  if (!existing) return { error: "Theme not found." };

  const updated = await prisma.shopTheme.update({
    where: { id: shopThemeId },
    data: { name: trimmed },
    include: themeInclude,
  });
  return { theme: shopThemeToState(updated) };
}

export async function duplicateShopTheme(
  shopId: string,
  shopThemeId: string,
): Promise<{ error?: string; theme?: ShopThemeState }> {
  const source = await prisma.shopTheme.findFirst({
    where: { id: shopThemeId, shopId },
    include: {
      theme: true,
      blockCodes: true,
      storefrontBlocks: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!source) return { error: "Theme not found." };

  const copyName = `${source.name} (copy)`.slice(0, 80);

  const created = await prisma.$transaction(async (tx) => {
    const row = await tx.shopTheme.create({
      data: {
        shopId,
        themeId: source.themeId,
        name: copyName,
        draftSettings: source.draftSettings as Prisma.InputJsonValue,
        publishedSettings: source.publishedSettings as Prisma.InputJsonValue,
        sharedCssSource: source.sharedCssSource,
        publishedAt: null,
        isActive: false,
      },
      include: themeInclude,
    });

    if (source.blockCodes.length > 0) {
      await tx.shopStorefrontBlockCode.createMany({
        data: source.blockCodes.map((code) => ({
          shopId,
          shopThemeId: row.id,
          handle: code.handle,
          title: code.title,
          liquidSource: code.liquidSource,
          schemaSource: code.schemaSource,
          cssSource: code.cssSource,
          system: code.system,
        })),
      });
    }

    if (source.storefrontBlocks.length > 0) {
      await tx.shopStorefrontBlock.createMany({
        data: source.storefrontBlocks.map((block) => ({
          shopId,
          shopThemeId: row.id,
          shopPageId: block.shopPageId,
          blockType: block.blockType,
          contentBlockId: block.contentBlockId,
          sortOrder: block.sortOrder,
          visible: block.visible,
          settings: (block.settings as Prisma.InputJsonValue) ?? undefined,
        })),
      });
    }

    return row;
  });

  return { theme: shopThemeToState(created) };
}

export async function deleteShopTheme(
  shopId: string,
  shopThemeId: string,
): Promise<{ error?: string }> {
  const row = await prisma.shopTheme.findFirst({
    where: { id: shopThemeId, shopId },
  });
  if (!row) return { error: "Theme not found." };
  if (row.isActive) {
    return { error: "Publish another theme before deleting the live theme." };
  }

  const count = await prisma.shopTheme.count({ where: { shopId } });
  if (count <= 1) return { error: "You need at least one theme installed." };

  await prisma.shopTheme.delete({ where: { id: shopThemeId } });
  return {};
}

export async function createShopThemeInstall(input: {
  shopId: string;
  name: string;
  settings: ThemeSettings;
  publishedSettings?: ThemeSettings;
  makeActive?: boolean;
  themeId?: string;
  codes?: Array<{
    handle: string;
    title: string;
    liquidSource: string;
    schemaSource: string;
    cssSource?: string;
    system?: boolean;
  }>;
  sharedCssSource?: string;
  layout?: Array<{
    blockType: string;
    contentBlockId?: string | null;
    sortOrder: number;
    visible: boolean;
    settings?: Record<string, unknown> | null;
  }>;
}): Promise<ShopThemeState> {
  const classic = await ensureClassicThemeCatalog();
  const themeId = input.themeId ?? classic.id;
  const draft = input.settings;
  const published = input.publishedSettings ?? draft;
  const name = input.name.trim().slice(0, 80) || "Imported theme";

  const created = await prisma.$transaction(async (tx) => {
    if (input.makeActive) {
      await tx.shopTheme.updateMany({
        where: { shopId: input.shopId, isActive: true },
        data: { isActive: false },
      });
    }

    const row = await tx.shopTheme.create({
      data: {
        shopId: input.shopId,
        themeId,
        name,
        draftSettings: themeSettingsJson(draft),
        publishedSettings: themeSettingsJson(published),
        sharedCssSource: sanitizeCssSource(input.sharedCssSource ?? ""),
        publishedAt: input.makeActive ? new Date() : null,
        isActive: Boolean(input.makeActive),
      },
      include: themeInclude,
    });

    if (input.codes && input.codes.length > 0) {
      await tx.shopStorefrontBlockCode.createMany({
        data: input.codes.map((code) => ({
          shopId: input.shopId,
          shopThemeId: row.id,
          handle: code.handle,
          title: code.title,
          liquidSource: code.liquidSource,
          schemaSource: code.schemaSource,
          cssSource: sanitizeCssSource(code.cssSource ?? ""),
          system: Boolean(code.system),
        })),
      });
    }

    if (input.layout && input.layout.length > 0) {
      await tx.shopStorefrontBlock.createMany({
        data: input.layout.map((block) => ({
          shopId: input.shopId,
          shopThemeId: row.id,
          shopPageId: null,
          blockType: block.blockType,
          contentBlockId: block.contentBlockId ?? null,
          sortOrder: block.sortOrder,
          visible: block.visible,
          settings: (block.settings as Prisma.InputJsonValue) ?? undefined,
        })),
      });
    }

    return row;
  });

  await seedThemeAssets(input.shopId, created.id);
  return shopThemeToState(created);
}
