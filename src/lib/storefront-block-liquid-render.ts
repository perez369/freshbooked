import { Liquid } from "liquidjs";
import type { MenuDto, MenuItemDto } from "@/lib/storefront-menus";
import { shopPagePublicPath } from "@/lib/shop-pages";
import type { StorefrontLayoutItem } from "@/lib/storefront-blocks";
import type { StorefrontPreviewData } from "@/lib/storefront-preview-data";
import type { BlockCodeDto } from "@/lib/storefront-block-code";
import {
  parseBlockSchema,
  resolveSectionSettings,
} from "@/lib/storefront-block-schema";
import {
  resolveThemeFont,
  themeCssVariables,
  themeFontCssFamily,
  type ThemeSettings,
} from "@/lib/storefront-theme";
import {
  buildShopMediaLookup,
  resolveMediaRefsInObject,
  resolveThemeMediaFields,
} from "@/lib/shop-media";
import { LAYOUT_BLOCK_HANDLE } from "@/lib/storefront-block-code-defaults";
import { sanitizeLiquidSource } from "@/lib/storefront-liquid";
import {
  buildPageStylesheets,
  injectStylesheetsIntoPageHtml,
  STYLESHEETS_LIQUID_VAR,
} from "@/lib/storefront-theme-styles";

export type StorefrontPageSegment =
  | { type: "html"; html: string }
  | { type: "island"; blockId: string };

export type StorefrontBlockRenderOutput = {
  /** Pre-rendered HTML for liquid-backed layout blocks */
  blockHtmlById: Record<string, string>;
  /** Full-page HTML from layout.liquid (null if missing). */
  pageHtml: string | null;
  /** Split page for React islands (booking, content, …). */
  pageSegments: StorefrontPageSegment[];
  errors: string[];
};

export const SF_ISLAND_MARKER = (blockId: string) => `<!--SF_ISLAND:${blockId}-->`;

export function splitPageHtmlIntoSegments(pageHtml: string): StorefrontPageSegment[] {
  const re = /<!--SF_ISLAND:([A-Za-z0-9_-]+)-->/g;
  const segments: StorefrontPageSegment[] = [];
  let lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = re.exec(pageHtml)) !== null) {
    if (match.index > lastIndex) {
      segments.push({ type: "html", html: pageHtml.slice(lastIndex, match.index) });
    }
    segments.push({ type: "island", blockId: match[1] });
    lastIndex = match.index + match[0].length;
  }
  if (lastIndex < pageHtml.length) {
    segments.push({ type: "html", html: pageHtml.slice(lastIndex) });
  }
  return segments;
}

const LIQUID_FILTERS = {
  money: (cents: unknown) => {
    const n = typeof cents === "number" ? cents : Number(cents);
    if (!Number.isFinite(n)) return "";
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(n / 100);
  },
  asset_url: (url: unknown) => {
    if (typeof url !== "string" || !url.trim()) return "";
    return url.trim();
  },
  default: (value: unknown, fallback: unknown) => {
    if (value === null || value === undefined || value === "") return fallback;
    return value;
  },
};

function createEngine(templates: Record<string, string>) {
  const engine = new Liquid({
    strictFilters: false,
    strictVariables: false,
    lenientIf: true,
    relativeReference: false,
    templates,
    cache: false,
  });
  for (const [name, fn] of Object.entries(LIQUID_FILTERS)) {
    engine.registerFilter(name, fn);
  }
  // Treat blank as empty-ish for Shopify-like `{% if x != blank %}`
  engine.registerFilter("blank", () => "");
  return engine;
}

type LiquidMenuLink = {
  label: string;
  url: string;
  open_in_new_tab: boolean;
  children: LiquidMenuLink[];
};

function menuItemToLink(item: MenuItemDto, blocks: StorefrontLayoutItem[]): LiquidMenuLink {
  return {
    label: item.label,
    url: resolveMenuUrl(item.linkType, item.linkValue, blocks),
    open_in_new_tab: item.openInNewTab,
    children: item.children.map((child) => menuItemToLink(child, blocks)),
  };
}

function menuLinks(menu: MenuDto | null, blocks: StorefrontLayoutItem[]) {
  if (!menu) return [];
  return menu.items.map((item) => menuItemToLink(item, blocks));
}

function resolveMenuUrl(
  linkType: string,
  linkValue: string | null,
  blocks: StorefrontLayoutItem[],
): string {
  switch (linkType) {
    case "home":
      return "/";
    case "account":
      return "/account";
    case "calendar":
      return "/calendar";
    case "page": {
      const slug = (linkValue ?? "").trim();
      return slug ? shopPagePublicPath(slug) : "/";
    }
    case "section": {
      const blockType = linkValue ?? "";
      const block =
        blocks.find((b) => b.visible && b.blockType === blockType) ??
        blocks.find((b) => b.blockType === blockType);
      return block ? `/#sf-block-${block.id}` : "/";
    }
    case "custom": {
      const raw = (linkValue ?? "").trim();
      if (!raw) return "/";
      if (raw.startsWith("http://") || raw.startsWith("https://") || raw.startsWith("/")) {
        return raw;
      }
      return `/${raw.replace(/^\/+/, "")}`;
    }
    default:
      return "/";
  }
}

export function buildLiquidStoreContext(input: {
  shopBaseUrl: string;
  data: StorefrontPreviewData;
  blocks: StorefrontLayoutItem[];
  headerMenu: MenuDto | null;
  footerMenu: MenuDto | null;
  theme: ThemeSettings;
}): Record<string, unknown> {
  const { data, blocks, headerMenu, footerMenu, theme, shopBaseUrl } = input;
  const cssVars = themeCssVariables(theme);
  const headingFont = resolveThemeFont(theme, theme.headingFont);
  const bodyFont = resolveThemeFont(theme, theme.bodyFont);
  const themeColors = {
    ...theme.colors,
    primary_text: theme.colors.primaryText,
    text_muted: theme.colors.textMuted,
  };

  return {
    shop: {
      name: data.shopName,
      slug: data.shopSlug,
      tagline: data.shopTagline,
      url: shopBaseUrl,
      email: data.contactEmail,
      phone: data.contactPhone,
      address: data.addressLine,
      about: data.aboutText,
      hero_headline: data.heroHeadline,
      hero_subtext: data.heroSubtext,
    },
    settings: { ...theme, colors: themeColors },
    theme: {
      logo_url: theme.logoUrl,
      hero_image_url: theme.heroImageUrl,
      colors: themeColors,
      css_variables: cssVars,
      fonts: {
        heading: themeFontCssFamily(headingFont),
        body: themeFontCssFamily(bodyFont),
      },
    },
    customer: {
      logged_in: data.member.signedIn,
      name: data.member.customerName,
      email: data.member.customerEmail,
      plan_name: data.member.subscribedPlanName,
      account_url: data.member.accountHref,
      login_url: data.member.loginHref,
    },
    menus: {
      main: menuLinks(headerMenu, blocks),
      footer: menuLinks(footerMenu, blocks),
    },
    blocks: blocks.map((block) => ({
      id: block.id,
      type: block.blockType,
      visible: block.visible,
      anchor: `sf-block-${block.id}`,
    })),
    services: data.services.map((service) => ({
      id: service.id,
      name: service.name,
      price_cents: service.priceCents,
      duration_minutes: service.durationMinutes,
      image_url: service.imageUrl,
    })),
    staff: data.stylists.map((member) => ({
      id: member.id,
      name: member.name,
      instagram: member.instagramHandle,
    })),
    plans: data.plans.map((plan) => ({
      id: plan.id,
      name: plan.name,
      description: plan.description,
      features: plan.features,
      price_cents: plan.priceCents,
      interval: plan.interval,
    })),
  };
}

function templatesMap(codes: BlockCodeDto[]): Record<string, string> {
  const map: Record<string, string> = {};
  for (const code of codes) {
    map[code.handle] = sanitizeLiquidSource(code.liquidSource);
  }
  return map;
}

/** Seed section.settings from shop copy when block settings are empty. */
function seedSettingsFromShop(
  handle: string,
  data: StorefrontPreviewData,
  theme: ThemeSettings,
): Record<string, unknown> {
  switch (handle) {
    case "hero":
      return {
        headline: data.heroHeadline || data.shopName,
        subtext: data.heroSubtext || data.shopTagline || "",
        image: theme.heroImageUrl || "",
      };
    case "about":
      return { heading: "About", body: data.aboutText || "" };
    case "contact":
      return {
        heading: "Contact",
        email: data.contactEmail || "",
        phone: data.contactPhone || "",
        address: data.addressLine || "",
      };
    case "calendar_subscribe":
      return {
        headline: data.calendarBlockHeadline || "Follow our calendar",
        body: data.calendarBlockBody || "",
      };
    default:
      return {};
  }
}

export async function renderStorefrontBlocksLiquid(input: {
  shopId: string;
  shopBaseUrl?: string;
  data: StorefrontPreviewData;
  blocks: StorefrontLayoutItem[];
  headerMenu: MenuDto | null;
  footerMenu: MenuDto | null;
  theme: ThemeSettings;
  blockCodes: BlockCodeDto[];
  sharedCssSource?: string;
}): Promise<StorefrontBlockRenderOutput> {
  const errors: string[] = [];
  const blockHtmlById: Record<string, string> = {};
  const codeByHandle = new Map(input.blockCodes.map((c) => [c.handle, c]));
  const mediaLookup = await buildShopMediaLookup(input.shopId);
  const resolvedTheme = resolveThemeMediaFields(input.theme, mediaLookup);
  const base = buildLiquidStoreContext({
    shopBaseUrl: input.shopBaseUrl ?? "/",
    data: input.data,
    blocks: input.blocks,
    headerMenu: input.headerMenu,
    footerMenu: input.footerMenu,
    theme: resolvedTheme,
  });
  const visibleBlockTypes = new Set(
    input.blocks.filter((block) => block.visible).map((block) => block.blockType),
  );
  const stylesheets = buildPageStylesheets({
    sharedCss: input.sharedCssSource ?? "",
    blockCodes: input.blockCodes,
    visibleBlockTypes,
  });
  const baseWithStyles = { ...base, [STYLESHEETS_LIQUID_VAR]: stylesheets };
  const engine = createEngine(templatesMap(input.blockCodes));

  const contentParts: string[] = [];

  for (const block of input.blocks) {
    if (!block.visible) continue;

    const code = codeByHandle.get(block.blockType);
    const parsed = code ? parseBlockSchema(code.schemaSource) : null;
    const isReact =
      block.blockType === "content" ||
      parsed?.schema?.renderer === "react" ||
      !code;

    if (isReact) {
      contentParts.push(
        `<div data-sf-block="${block.id}" id="sf-block-${block.id}">${SF_ISLAND_MARKER(block.id)}</div>`,
      );
      continue;
    }

    if (!parsed?.schema) {
      errors.push(`${block.blockType}.schema: ${parsed?.error ?? "invalid"}`);
      contentParts.push(
        `<div data-sf-block="${block.id}" id="sf-block-${block.id}">${SF_ISLAND_MARKER(block.id)}</div>`,
      );
      continue;
    }

    const saved = (block.settings ?? {}) as Record<string, unknown>;
    const shopSeed = seedSettingsFromShop(block.blockType, input.data, resolvedTheme);
    const mergedSaved = { ...shopSeed, ...saved };
    const sectionSettings = resolveMediaRefsInObject(
      resolveSectionSettings(parsed.schema, mergedSaved),
      mediaLookup,
    );

    const context = {
      ...baseWithStyles,
      section: {
        id: block.id,
        type: block.blockType,
        anchor: `sf-block-${block.id}`,
        settings: sectionSettings,
      },
    };

    try {
      const html = await engine.parseAndRender(
        sanitizeLiquidSource(code!.liquidSource),
        context,
      );
      const wrapped = `<div data-sf-block="${block.id}" id="sf-block-${block.id}">${String(html)}</div>`;
      blockHtmlById[block.id] = wrapped;
      contentParts.push(wrapped);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Liquid render failed.";
      errors.push(`${block.blockType}.liquid: ${message}`);
      contentParts.push(
        `<div data-sf-block="${block.id}" id="sf-block-${block.id}">${SF_ISLAND_MARKER(block.id)}</div>`,
      );
    }
  }

  const contentForIndex = contentParts.join("\n");
  let pageHtml: string | null = null;
  const layoutCode = codeByHandle.get(LAYOUT_BLOCK_HANDLE);

  if (layoutCode) {
    const layoutParsed = parseBlockSchema(layoutCode.schemaSource);
    if (!layoutParsed.schema) {
      errors.push(`layout.schema: ${layoutParsed.error ?? "invalid"}`);
    } else {
  const layoutSettings = resolveMediaRefsInObject(
        resolveSectionSettings(
        layoutParsed.schema,
        (input.theme.layoutSettings ?? {}) as Record<string, unknown>,
      ),
        mediaLookup,
      );
      try {
        const CONTENT_TOKEN = "SF_CONTENT_FOR_INDEX_TOKEN";
        const renderedLayout = String(
          await engine.parseAndRender(sanitizeLiquidSource(layoutCode.liquidSource), {
            ...baseWithStyles,
            content_for_index: CONTENT_TOKEN,
            section: {
              id: "layout",
              type: "layout",
              anchor: "sf-layout",
              settings: layoutSettings,
            },
          }),
        );
        pageHtml = renderedLayout.includes(CONTENT_TOKEN)
          ? renderedLayout.replaceAll(CONTENT_TOKEN, contentForIndex)
          : `${renderedLayout}\n${contentForIndex}`;
        pageHtml = injectStylesheetsIntoPageHtml(pageHtml, stylesheets);
      } catch (err) {
        const message = err instanceof Error ? err.message : "Layout render failed.";
        errors.push(`layout.liquid: ${message}`);
      }
    }
  }

  if (!pageHtml) {
    pageHtml = injectStylesheetsIntoPageHtml(
      `<div class="sf-page">${contentForIndex}</div>`,
      stylesheets,
    );
  }

  return {
    blockHtmlById,
    pageHtml,
    pageSegments: splitPageHtmlIntoSegments(pageHtml),
    errors,
  };
}

export async function renderBlockCodePreview(input: {
  shopId?: string;
  liquidSource: string;
  schemaSource: string;
  settings?: Record<string, unknown>;
  blockCodes: BlockCodeDto[];
  data: StorefrontPreviewData;
  theme: ThemeSettings;
}): Promise<{ html?: string; error?: string }> {
  const parsed = parseBlockSchema(input.schemaSource);
  if (!parsed.schema) return { error: parsed.error ?? "Invalid schema." };

  const mediaLookup = input.shopId
    ? await buildShopMediaLookup(input.shopId)
    : new Map<string, string>();
  const resolvedTheme = input.shopId
    ? resolveThemeMediaFields(input.theme, mediaLookup)
    : input.theme;

  const sectionSettings = input.shopId
    ? resolveMediaRefsInObject(
        resolveSectionSettings(parsed.schema, input.settings ?? null),
        mediaLookup,
      )
    : resolveSectionSettings(parsed.schema, input.settings ?? null);
  const base = buildLiquidStoreContext({
    shopBaseUrl: "/",
    data: input.data,
    blocks: [],
    headerMenu: null,
    footerMenu: null,
    theme: resolvedTheme,
  });
  const engine = createEngine(templatesMap(input.blockCodes));
  try {
    const html = await engine.parseAndRender(sanitizeLiquidSource(input.liquidSource), {
      ...base,
      section: {
        id: "preview",
        type: "preview",
        anchor: "sf-block-preview",
        settings: sectionSettings,
      },
    });
    return { html: String(html) };
  } catch (err) {
    return { error: err instanceof Error ? err.message : "Liquid render failed." };
  }
}
