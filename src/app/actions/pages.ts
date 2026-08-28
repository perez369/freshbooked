"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  createShopPage,
  deleteShopPage,
  listShopPages,
  shopPagePublicPath,
  updateShopPage,
  type ShopPageDto,
} from "@/lib/shop-pages";
import { ensureActiveShopTheme } from "@/lib/shop-theme";

export type PageFormState = { error?: string; ok?: boolean; page?: ShopPageDto };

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

function revalidatePagePaths(page?: { slug: string }) {
  revalidatePath("/admin/pages");
  if (page) revalidatePath(shopPagePublicPath(page.slug));
}

export async function getPagesForAdmin(): Promise<{ pages: ShopPageDto[]; error?: string }> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { pages: [], error: "Sign in required." };
  const pages = await listShopPages(shopId);
  return { pages };
}

export async function createPageAction(
  _prev: PageFormState,
  formData: FormData,
): Promise<PageFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const title = String(formData.get("title") ?? "");
  const slugRaw = String(formData.get("slug") ?? "").trim();
  const result = await createShopPage(shopId, {
    title,
    slug: slugRaw || undefined,
    metaTitle: String(formData.get("metaTitle") ?? "") || null,
    metaDescription: String(formData.get("metaDescription") ?? "") || null,
    visible: formData.get("visible") === "on",
  });

  if (result.error || !result.page) return { error: result.error ?? "Could not create page." };
  revalidatePagePaths(result.page);
  return { ok: true, page: result.page };
}

export async function updatePageAction(
  pageId: string,
  _prev: PageFormState,
  formData: FormData,
): Promise<PageFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const result = await updateShopPage(shopId, pageId, {
    title: String(formData.get("title") ?? ""),
    slug: String(formData.get("slug") ?? ""),
    metaTitle: String(formData.get("metaTitle") ?? "") || null,
    metaDescription: String(formData.get("metaDescription") ?? "") || null,
    visible: formData.get("visible") === "on",
  });

  if (result.error || !result.page) return { error: result.error ?? "Could not update page." };
  revalidatePagePaths(result.page);
  return { ok: true, page: result.page };
}

export async function deletePageAction(pageId: string): Promise<PageFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const { listShopPages: listPages } = await import("@/lib/shop-pages");
  const existing = (await listPages(shopId)).find((p) => p.id === pageId);
  const result = await deleteShopPage(shopId, pageId);
  if (result.error) return result;
  if (existing) revalidatePagePaths(existing);
  revalidatePath("/admin/pages");
  return { ok: true };
}

export async function getActiveThemeIdForPages(): Promise<string | null> {
  const shopId = await getAuthedShopId();
  if (!shopId) return null;
  const theme = await ensureActiveShopTheme(shopId);
  return theme.shopThemeId;
}
