"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  listShopMenus,
  type MenuDto,
  type MenuLinkType,
  MENU_LINK_TYPES,
} from "@/lib/storefront-menus";
import { prisma } from "@/lib/prisma";

export type MenuFormState = { error?: string; ok?: boolean };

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

async function getMenuForShop(menuId: string, shopId: string) {
  return prisma.shopMenu.findFirst({
    where: { id: menuId, shopId },
    select: { id: true },
  });
}

function parseLinkType(raw: string): MenuLinkType {
  return MENU_LINK_TYPES.some((t) => t.value === raw) ? (raw as MenuLinkType) : "custom";
}

export async function getMenusForEditor(): Promise<{ menus: MenuDto[]; error?: string }> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { menus: [], error: "Sign in required." };
  const menus = await listShopMenus(shopId);
  return { menus };
}

export async function addMenuItem(
  menuId: string,
  _prev: MenuFormState,
  formData: FormData,
): Promise<MenuFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const menu = await getMenuForShop(menuId, shopId);
  if (!menu) return { error: "Menu not found." };

  const label = String(formData.get("label") ?? "").trim();
  if (!label) return { error: "Label is required." };

  const linkType = parseLinkType(String(formData.get("linkType") ?? "custom"));
  const linkValueRaw = String(formData.get("linkValue") ?? "").trim();
  const linkValue = linkValueRaw || null;
  const parentIdRaw = String(formData.get("parentId") ?? "").trim();
  const parentId = parentIdRaw || null;
  const openInNewTab = formData.get("openInNewTab") === "on";

  if (parentId) {
    const parent = await prisma.shopMenuItem.findFirst({
      where: { id: parentId, menuId: menu.id, parentId: null },
    });
    if (!parent) return { error: "Invalid parent item." };
  }

  const max = await prisma.shopMenuItem.aggregate({
    where: { menuId: menu.id, parentId },
    _max: { sortOrder: true },
  });

  await prisma.shopMenuItem.create({
    data: {
      menuId: menu.id,
      parentId,
      label,
      linkType,
      linkValue,
      openInNewTab,
      sortOrder: (max._max.sortOrder ?? -1) + 1,
    },
  });

  revalidateStorefront();
  return { ok: true };
}

export async function updateMenuItem(
  itemId: string,
  _prev: MenuFormState,
  formData: FormData,
): Promise<MenuFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const item = await prisma.shopMenuItem.findFirst({
    where: { id: itemId, menu: { shopId } },
    select: { id: true, menuId: true },
  });
  if (!item) return { error: "Item not found." };

  const label = String(formData.get("label") ?? "").trim();
  if (!label) return { error: "Label is required." };

  const linkType = parseLinkType(String(formData.get("linkType") ?? "custom"));
  const linkValueRaw = String(formData.get("linkValue") ?? "").trim();
  const openInNewTab = formData.get("openInNewTab") === "on";

  await prisma.shopMenuItem.update({
    where: { id: item.id },
    data: {
      label,
      linkType,
      linkValue: linkValueRaw || null,
      openInNewTab,
    },
  });

  revalidateStorefront();
  return { ok: true };
}

export async function deleteMenuItem(itemId: string): Promise<MenuFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const item = await prisma.shopMenuItem.findFirst({
    where: { id: itemId, menu: { shopId } },
    select: { id: true },
  });
  if (!item) return { error: "Item not found." };

  await prisma.shopMenuItem.delete({ where: { id: item.id } });
  revalidateStorefront();
  return { ok: true };
}

export async function saveMenuItemOrder(
  menuId: string,
  orderedIds: string[],
): Promise<MenuFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const menu = await getMenuForShop(menuId, shopId);
  if (!menu) return { error: "Menu not found." };

  const items = await prisma.shopMenuItem.findMany({
    where: { menuId: menu.id, parentId: null },
    select: { id: true },
  });
  const valid = new Set(items.map((i) => i.id));
  if (orderedIds.length !== items.length || orderedIds.some((id) => !valid.has(id))) {
    return { error: "Invalid menu order." };
  }

  await prisma.$transaction(
    orderedIds.map((id, index) =>
      prisma.shopMenuItem.update({
        where: { id },
        data: { sortOrder: index },
      }),
    ),
  );

  revalidateStorefront();
  return { ok: true };
}

function revalidateStorefront() {
  revalidatePath("/");
  revalidatePath("/admin/storefront/blocks");
}
