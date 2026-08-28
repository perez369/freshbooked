"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  deleteShopTheme,
  duplicateShopTheme,
  listShopThemes,
  publishShopTheme,
  renameShopTheme,
  type ShopThemeListItem,
  type ShopThemeState,
} from "@/lib/shop-theme";
import {
  exportShopThemeZip,
  importShopThemeZip,
} from "@/lib/storefront-theme-package";

export type ThemesActionState = {
  error?: string;
  ok?: boolean;
  theme?: ShopThemeState;
  themes?: ShopThemeListItem[];
};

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

function revalidateThemePaths(shopThemeId?: string) {
  revalidatePath("/");
  revalidatePath("/admin/storefront");
  revalidatePath("/admin/storefront/themes");
  revalidatePath("/admin/storefront/blocks");
  revalidatePath("/admin/storefront/code");
  if (shopThemeId) {
    revalidatePath(`/admin/storefront/${shopThemeId}/blocks`);
    revalidatePath(`/admin/storefront/${shopThemeId}/code`);
  }
}

export async function getThemesForAdmin(): Promise<{
  themes: ShopThemeListItem[];
  error?: string;
}> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { themes: [], error: "Sign in required." };
  return { themes: await listShopThemes(shopId) };
}

export async function renameThemeAction(
  shopThemeId: string,
  name: string,
): Promise<ThemesActionState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  const result = await renameShopTheme(shopId, shopThemeId, name);
  if (result.error) return { error: result.error };
  revalidateThemePaths(shopThemeId);
  return { ok: true, theme: result.theme };
}

export async function duplicateThemeAction(
  shopThemeId: string,
): Promise<ThemesActionState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  const result = await duplicateShopTheme(shopId, shopThemeId);
  if (result.error) return { error: result.error };
  revalidateThemePaths(result.theme?.shopThemeId);
  return { ok: true, theme: result.theme };
}

export async function deleteThemeAction(
  shopThemeId: string,
): Promise<ThemesActionState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  const result = await deleteShopTheme(shopId, shopThemeId);
  if (result.error) return { error: result.error };
  revalidateThemePaths();
  return { ok: true };
}

/** Publish draft settings and make this the live storefront theme. */
export async function publishThemeLiveAction(
  shopThemeId: string,
): Promise<ThemesActionState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  try {
    const theme = await publishShopTheme(shopId, {
      shopThemeId,
      makeActive: true,
    });
    revalidateThemePaths(shopThemeId);
    return { ok: true, theme };
  } catch {
    return { error: "Could not publish theme." };
  }
}

export async function exportThemeZipAction(
  shopThemeId: string,
): Promise<{ error?: string; filename?: string; base64?: string }> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const result = await exportShopThemeZip(shopId, shopThemeId);
  if (result.error || !result.bytes || !result.filename) {
    return { error: result.error ?? "Export failed." };
  }

  let binary = "";
  for (const byte of result.bytes) {
    binary += String.fromCharCode(byte);
  }
  return {
    filename: result.filename,
    base64: btoa(binary),
  };
}

export async function importThemeZipAction(
  _prev: ThemesActionState,
  formData: FormData,
): Promise<ThemesActionState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const file = formData.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return { error: "Choose a theme zip file to import." };
  }
  if (file.size > 8_000_000) {
    return { error: "Theme zip must be under 8MB." };
  }

  const buffer = await file.arrayBuffer();
  const result = await importShopThemeZip(shopId, buffer);
  if (result.error) return { error: result.error };

  revalidateThemePaths(result.shopThemeId);
  return { ok: true };
}
