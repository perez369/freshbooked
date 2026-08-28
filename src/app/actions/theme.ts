"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  discardShopThemeDraft,
  publishShopTheme,
  saveShopThemeDraft,
  type ShopThemeState,
} from "@/lib/shop-theme";
import {
  themeSettingsFromFormData,
  type ThemeSettings,
} from "@/lib/storefront-theme";

export type ThemeFormState = {
  error?: string;
  ok?: boolean;
  theme?: ShopThemeState;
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

function revalidateThemeEditor(shopThemeId?: string) {
  revalidatePath("/");
  revalidatePath("/admin/storefront");
  revalidatePath("/admin/storefront/blocks");
  revalidatePath("/admin/storefront/code");
  if (shopThemeId) {
    revalidatePath(`/admin/storefront/${shopThemeId}/blocks`);
    revalidatePath(`/admin/storefront/${shopThemeId}/code`);
  }
}

export async function saveThemeDraft(
  _prev: ThemeFormState,
  formData: FormData,
): Promise<ThemeFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const shopThemeId = String(formData.get("shopThemeId") ?? "").trim() || undefined;
  const next: ThemeSettings = themeSettingsFromFormData(formData);

  try {
    const theme = await saveShopThemeDraft(shopId, next, shopThemeId);
    revalidateThemeEditor(theme.shopThemeId);
    return { ok: true, theme };
  } catch {
    return { error: "Could not save theme settings." };
  }
}

export async function publishTheme(shopThemeId?: string): Promise<ThemeFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  try {
    const theme = await publishShopTheme(shopId, {
      shopThemeId,
      makeActive: false,
    });
    revalidateThemeEditor(theme.shopThemeId);
    return { ok: true, theme };
  } catch {
    return { error: "Could not publish theme." };
  }
}

export async function discardThemeDraft(shopThemeId?: string): Promise<ThemeFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  try {
    const theme = await discardShopThemeDraft(shopId, shopThemeId);
    revalidateThemeEditor(theme.shopThemeId);
    return { ok: true, theme };
  } catch {
    return { error: "Could not discard draft." };
  }
}
