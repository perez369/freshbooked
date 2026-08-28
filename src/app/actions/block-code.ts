"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  ensureDefaultBlockCodes,
  getBlockCodeByHandle,
  getThemeSharedCssSource,
  listShopBlockCodes,
  validateBlockCodeWrite,
  type BlockCodeDto,
  type BlockCodeFileKind,
} from "@/lib/storefront-block-code";
import { renderBlockCodePreview } from "@/lib/storefront-block-liquid-render";
import { DEFAULT_THEME_SETTINGS } from "@/lib/storefront-theme";
import { sanitizeCssSource } from "@/lib/storefront-theme-styles";
import { ensureActiveShopTheme } from "@/lib/shop-theme";
import { prisma } from "@/lib/prisma";

export type BlockCodeFormState = { error?: string; ok?: boolean };

async function getAuthedShopId(): Promise<string | null> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return null;
  try {
    await requireOwnerSession(ctx.shop.id);
    return ctx.shop.id;
  } catch {
    return null;
  }
}

async function resolveThemeId(shopId: string, shopThemeId?: string | null) {
  if (shopThemeId) {
    const row = await prisma.shopTheme.findFirst({
      where: { id: shopThemeId, shopId },
      select: { id: true },
    });
    return row?.id ?? null;
  }
  return (await ensureActiveShopTheme(shopId)).shopThemeId;
}

function revalidatePaths(shopThemeId?: string) {
  revalidatePath("/");
  revalidatePath("/admin/storefront");
  revalidatePath("/admin/storefront/blocks");
  revalidatePath("/admin/storefront/code");
  if (shopThemeId) {
    revalidatePath(`/admin/storefront/${shopThemeId}/blocks`);
    revalidatePath(`/admin/storefront/${shopThemeId}/code`);
  }
}

export async function getBlockCodesForEditor(shopThemeId?: string): Promise<{
  codes: BlockCodeDto[];
  sharedCssSource: string;
  error?: string;
}> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { codes: [], sharedCssSource: "", error: "Sign in required." };
  await ensureDefaultBlockCodes(shopId, shopThemeId);
  const [codes, sharedCssSource] = await Promise.all([
    listShopBlockCodes(shopId, shopThemeId),
    getThemeSharedCssSource(shopId, shopThemeId),
  ]);
  return { codes, sharedCssSource };
}

export async function saveBlockCodeFile(
  handle: string,
  kind: BlockCodeFileKind,
  _prev: BlockCodeFormState,
  formData: FormData,
): Promise<BlockCodeFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const shopThemeId = String(formData.get("shopThemeId") ?? "").trim() || undefined;
  const source = String(formData.get("source") ?? "");

  if (kind === "css" && handle === "theme") {
    const themeId = await resolveThemeId(shopId, shopThemeId);
    if (!themeId) return { error: "Theme not found." };
    await prisma.shopTheme.update({
      where: { id: themeId },
      data: { sharedCssSource: sanitizeCssSource(source) },
    });
    revalidatePaths(shopThemeId);
    return { ok: true };
  }

  const existing = await getBlockCodeByHandle(shopId, handle, shopThemeId);
  if (!existing) return { error: "Block not found." };

  const validated = validateBlockCodeWrite({
    handle,
    title: existing.title,
    liquidSource: kind === "liquid" ? source : existing.liquidSource,
    schemaSource: kind === "schema" ? source : existing.schemaSource,
    cssSource: kind === "css" ? source : existing.cssSource,
  });
  if ("error" in validated) return { error: validated.error };

  await prisma.shopStorefrontBlockCode.update({
    where: { id: existing.id },
    data: {
      liquidSource: validated.liquidSource ?? existing.liquidSource,
      schemaSource: validated.schemaSource ?? existing.schemaSource,
      cssSource: validated.cssSource ?? existing.cssSource,
    },
  });

  revalidatePaths(shopThemeId);
  return { ok: true };
}

export async function createCustomBlockCode(
  _prev: BlockCodeFormState,
  formData: FormData,
): Promise<BlockCodeFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const shopThemeIdRaw = String(formData.get("shopThemeId") ?? "").trim();
  const themeId = await resolveThemeId(shopId, shopThemeIdRaw || null);
  if (!themeId) return { error: "Theme not found." };

  const validated = validateBlockCodeWrite({
    handle: String(formData.get("handle") ?? ""),
    title: String(formData.get("title") ?? ""),
    liquidSource: String(
      formData.get("liquidSource") ??
        `<section id="{{ section.anchor }}" class="sf-section">
  <div class="sf-card">
    <h2 class="sf-heading">{{ section.settings.heading }}</h2>
    <p class="sf-muted">{{ section.settings.body }}</p>
  </div>
</section>
`,
    ),
    schemaSource: String(
      formData.get("schemaSource") ??
        `{
  "name": "Custom block",
  "renderer": "liquid",
  "settings": [
    { "type": "text", "id": "heading", "label": "Heading", "default": "Heading" },
    { "type": "textarea", "id": "body", "label": "Body", "default": "Body text" }
  ]
}
`,
    ),
  });
  if ("error" in validated) return { error: validated.error };

  const taken = await prisma.shopStorefrontBlockCode.findUnique({
    where: { shopThemeId_handle: { shopThemeId: themeId, handle: validated.handle } },
  });
  if (taken) return { error: "That block handle already exists." };

  await prisma.shopStorefrontBlockCode.create({
    data: {
      shopId,
      shopThemeId: themeId,
      handle: validated.handle,
      title: validated.title,
      system: false,
      liquidSource: validated.liquidSource!,
      schemaSource: validated.schemaSource!,
      cssSource: "",
    },
  });

  revalidatePaths(themeId);
  return { ok: true };
}

export async function deleteCustomBlockCode(
  handle: string,
  shopThemeId?: string,
): Promise<BlockCodeFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return { error: "Theme not found." };

  const existing = await getBlockCodeByHandle(shopId, handle, themeId);
  if (!existing) return { error: "Block not found." };
  if (existing.system) return { error: "System blocks cannot be deleted." };

  const inUse = await prisma.shopStorefrontBlock.count({
    where: { shopThemeId: themeId, blockType: handle },
  });
  if (inUse > 0) {
    return { error: "Remove this block from the page layout before deleting its code." };
  }

  await prisma.shopStorefrontBlockCode.delete({ where: { id: existing.id } });
  revalidatePaths(themeId);
  return { ok: true };
}

export async function previewBlockCodeFile(
  handle: string,
  liquidSource: string,
  schemaSource: string,
  shopThemeId?: string,
): Promise<{ html?: string; error?: string }> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const codes = await listShopBlockCodes(shopId, shopThemeId);
  return renderBlockCodePreview({
    shopId,
    liquidSource,
    schemaSource,
    blockCodes: codes,
    data: {
      shopName: "Demo Shop",
      shopSlug: "demo",
      shopTagline: "Your tagline",
      heroHeadline: "Welcome",
      heroSubtext: "Book online",
      accentColor: null,
      theme: DEFAULT_THEME_SETTINGS,
      aboutText: "About us",
      contactEmail: "hello@example.com",
      contactPhone: null,
      addressLine: null,
      calendarBlockHeadline: null,
      calendarBlockBody: null,
      servicesLayout: "LIST",
      services: [
        {
          id: "1",
          name: "Consultation",
          priceCents: 5000,
          durationMinutes: 60,
          imageUrl: null,
          shopId: "demo",
          createdAt: new Date(),
          updatedAt: new Date(),
        },
      ],
      stylists: [],
      contentById: {},
      plans: [],
      member: {
        signedIn: false,
        customerName: null,
        customerEmail: null,
        customerPhone: null,
        subscribedPlanId: null,
        subscribedPlanName: null,
        accountHref: "/account",
        loginHref: "/login",
      },
      defaultDateYmd: "2026-01-01",
    },
    theme: DEFAULT_THEME_SETTINGS,
  });
}
