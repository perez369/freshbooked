import { prisma } from "@/lib/prisma";
import { shopPagePublicPath } from "@/lib/shop-pages";
import { STOREFRONT_BLOCK_LABELS } from "@/lib/storefront-blocks";

export const MAIN_MENU_HANDLE = "main-menu";
export const FOOTER_MENU_HANDLE = "footer";

export const MENU_LINK_TYPES = [
  { value: "home", label: "Home", needsValue: false },
  { value: "page", label: "Store page", needsValue: true },
  { value: "section", label: "Page section", needsValue: true },
  { value: "custom", label: "Custom link", needsValue: true },
  { value: "account", label: "Member account", needsValue: false },
  { value: "calendar", label: "Calendar page", needsValue: false },
] as const;

export type MenuLinkType = (typeof MENU_LINK_TYPES)[number]["value"];

export type MenuItemDto = {
  id: string;
  label: string;
  linkType: MenuLinkType;
  linkValue: string | null;
  openInNewTab: boolean;
  sortOrder: number;
  parentId: string | null;
  children: MenuItemDto[];
};

export type MenuDto = {
  id: string;
  handle: string;
  title: string;
  items: MenuItemDto[];
};

export type LayoutBlockRef = {
  id: string;
  blockType: string;
  visible: boolean;
};

const SECTION_BLOCK_TYPES = [
  "hero",
  "about",
  "services",
  "staff",
  "booking",
  "contact",
  "plans",
  "calendar_subscribe",
] as const;

const SECTION_LINK_OPTIONS = SECTION_BLOCK_TYPES.map((value) => ({
  value,
  label: STOREFRONT_BLOCK_LABELS[value] || value,
}));

export function sectionLinkOptions() {
  return SECTION_LINK_OPTIONS;
}

export function pageLinkOptions(pages: Array<{ slug: string; title: string; visible: boolean }>) {
  return pages
    .filter((page) => page.visible)
    .map((page) => ({ value: page.slug, label: page.title }));
}

function isLinkType(value: string): value is MenuLinkType {
  return MENU_LINK_TYPES.some((t) => t.value === value);
}

function buildTree(
  rows: {
    id: string;
    label: string;
    linkType: string;
    linkValue: string | null;
    openInNewTab: boolean;
    sortOrder: number;
    parentId: string | null;
  }[],
): MenuItemDto[] {
  const nodes = new Map<string, MenuItemDto>();
  for (const row of rows) {
    nodes.set(row.id, {
      id: row.id,
      label: row.label,
      linkType: isLinkType(row.linkType) ? row.linkType : "custom",
      linkValue: row.linkValue,
      openInNewTab: row.openInNewTab,
      sortOrder: row.sortOrder,
      parentId: row.parentId,
      children: [],
    });
  }
  const roots: MenuItemDto[] = [];
  for (const node of nodes.values()) {
    if (node.parentId && nodes.has(node.parentId)) {
      nodes.get(node.parentId)!.children.push(node);
    } else {
      roots.push(node);
    }
  }
  const sortRec = (items: MenuItemDto[]) => {
    items.sort((a, b) => a.sortOrder - b.sortOrder);
    for (const item of items) sortRec(item.children);
  };
  sortRec(roots);
  return roots;
}

export function resolveMenuItemHref(
  item: Pick<MenuItemDto, "linkType" | "linkValue">,
  layoutBlocks: LayoutBlockRef[],
): string {
  switch (item.linkType) {
    case "home":
      return "/";
    case "page": {
      const slug = (item.linkValue ?? "").trim();
      return slug ? shopPagePublicPath(slug) : "/";
    }
    case "account":
      return "/account";
    case "calendar":
      return "/calendar";
    case "section": {
      const blockType = item.linkValue ?? "";
      const block =
        layoutBlocks.find((b) => b.visible && b.blockType === blockType) ??
        layoutBlocks.find((b) => b.blockType === blockType);
      return block ? `/#sf-block-${block.id}` : "/";
    }
    case "custom": {
      const raw = (item.linkValue ?? "").trim();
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

export function menusForTheme(
  menus: MenuDto[],
  theme: {
    showHeaderMenu: boolean;
    headerMenuHandle: string;
    showFooterMenu: boolean;
    footerMenuHandle: string;
  },
): { headerMenu: MenuDto | null; footerMenu: MenuDto | null } {
  return {
    headerMenu: theme.showHeaderMenu
      ? (menus.find((m) => m.handle === theme.headerMenuHandle) ?? null)
      : null,
    footerMenu: theme.showFooterMenu
      ? (menus.find((m) => m.handle === theme.footerMenuHandle) ?? null)
      : null,
  };
}

export async function listShopMenus(shopId: string): Promise<MenuDto[]> {
  const menus = await prisma.shopMenu.findMany({
    where: { shopId },
    orderBy: { title: "asc" },
    include: {
      items: { orderBy: { sortOrder: "asc" } },
    },
  });
  return menus.map((menu) => ({
    id: menu.id,
    handle: menu.handle,
    title: menu.title,
    items: buildTree(menu.items),
  }));
}

export async function getShopMenuByHandle(
  shopId: string,
  handle: string,
): Promise<MenuDto | null> {
  const menu = await prisma.shopMenu.findUnique({
    where: { shopId_handle: { shopId, handle } },
    include: { items: { orderBy: { sortOrder: "asc" } } },
  });
  if (!menu) return null;
  return {
    id: menu.id,
    handle: menu.handle,
    title: menu.title,
    items: buildTree(menu.items),
  };
}

export async function ensureDefaultShopMenus(
  shopId: string,
  features: { scheduling: boolean; memberships: boolean; events: boolean },
) {
  const existing = await prisma.shopMenu.count({ where: { shopId } });
  if (existing > 0) return;

  const mainItems: {
    label: string;
    linkType: MenuLinkType;
    linkValue?: string;
    sortOrder: number;
  }[] = [{ label: "Home", linkType: "home", sortOrder: 0 }];

  let order = 1;
  if (features.scheduling) {
    mainItems.push(
      { label: "Services", linkType: "section", linkValue: "services", sortOrder: order++ },
      { label: "Book", linkType: "section", linkValue: "booking", sortOrder: order++ },
    );
  }
  if (features.memberships) {
    mainItems.push({
      label: "Memberships",
      linkType: "section",
      linkValue: "plans",
      sortOrder: order++,
    });
  }
  mainItems.push(
    { label: "Contact", linkType: "section", linkValue: "contact", sortOrder: order++ },
    { label: "Account", linkType: "account", sortOrder: order++ },
  );

  const footerItems: {
    label: string;
    linkType: MenuLinkType;
    linkValue?: string;
    sortOrder: number;
  }[] = [
    { label: "Home", linkType: "home", sortOrder: 0 },
    { label: "Contact", linkType: "section", linkValue: "contact", sortOrder: 1 },
  ];
  if (features.memberships || features.events) {
    footerItems.push({
      label: "Calendar",
      linkType: "calendar",
      sortOrder: 2,
    });
  }

  await prisma.shopMenu.create({
    data: {
      shopId,
      handle: MAIN_MENU_HANDLE,
      title: "Main menu",
      items: { create: mainItems },
    },
  });

  await prisma.shopMenu.create({
    data: {
      shopId,
      handle: FOOTER_MENU_HANDLE,
      title: "Footer menu",
      items: { create: footerItems },
    },
  });
}
