import { prisma } from "@/lib/prisma";

export const RESERVED_PAGE_SLUGS = new Set([
  "admin",
  "account",
  "api",
  "calendar",
  "login",
  "manage",
  "pages",
  "_next",
  "favicon.ico",
  "robots.txt",
  "sitemap.xml",
]);

export type ShopPageDto = {
  id: string;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  visible: boolean;
  sortOrder: number;
  createdAt: string;
  updatedAt: string;
};

export function normalizePageSlug(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 80);
}

export function validatePageSlug(slug: string): string | null {
  if (!slug) return "Slug is required.";
  if (slug.length < 2) return "Slug must be at least 2 characters.";
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
    return "Use lowercase letters, numbers, and hyphens only.";
  }
  if (RESERVED_PAGE_SLUGS.has(slug)) return `"${slug}" is reserved.`;
  return null;
}

function toDto(row: {
  id: string;
  slug: string;
  title: string;
  metaTitle: string | null;
  metaDescription: string | null;
  visible: boolean;
  sortOrder: number;
  createdAt: Date;
  updatedAt: Date;
}): ShopPageDto {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    metaTitle: row.metaTitle,
    metaDescription: row.metaDescription,
    visible: row.visible,
    sortOrder: row.sortOrder,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listShopPages(shopId: string): Promise<ShopPageDto[]> {
  const rows = await prisma.shopPage.findMany({
    where: { shopId },
    orderBy: [{ sortOrder: "asc" }, { title: "asc" }],
  });
  return rows.map(toDto);
}

export async function getShopPageById(
  shopId: string,
  pageId: string,
): Promise<ShopPageDto | null> {
  const row = await prisma.shopPage.findFirst({
    where: { id: pageId, shopId },
  });
  return row ? toDto(row) : null;
}

export async function getVisibleShopPageBySlug(
  shopId: string,
  slug: string,
): Promise<ShopPageDto | null> {
  const row = await prisma.shopPage.findFirst({
    where: { shopId, slug, visible: true },
  });
  return row ? toDto(row) : null;
}

export async function createShopPage(
  shopId: string,
  input: {
    title: string;
    slug?: string;
    metaTitle?: string | null;
    metaDescription?: string | null;
    visible?: boolean;
  },
): Promise<{ error?: string; page?: ShopPageDto }> {
  const title = input.title.trim().slice(0, 120);
  if (!title) return { error: "Title is required." };

  const slug = normalizePageSlug(input.slug?.trim() || title);
  const slugError = validatePageSlug(slug);
  if (slugError) return { error: slugError };

  const existing = await prisma.shopPage.findUnique({
    where: { shopId_slug: { shopId, slug } },
  });
  if (existing) return { error: "A page with that slug already exists." };

  const maxOrder = await prisma.shopPage.aggregate({
    where: { shopId },
    _max: { sortOrder: true },
  });

  try {
    const row = await prisma.shopPage.create({
      data: {
        shopId,
        slug,
        title,
        metaTitle: input.metaTitle?.trim().slice(0, 120) || null,
        metaDescription: input.metaDescription?.trim().slice(0, 320) || null,
        visible: input.visible !== false,
        sortOrder: (maxOrder._max.sortOrder ?? -1) + 1,
      },
    });
    return { page: toDto(row) };
  } catch {
    return { error: "Could not create page." };
  }
}

export async function updateShopPage(
  shopId: string,
  pageId: string,
  input: {
    title?: string;
    slug?: string;
    metaTitle?: string | null;
    metaDescription?: string | null;
    visible?: boolean;
  },
): Promise<{ error?: string; page?: ShopPageDto }> {
  const existing = await prisma.shopPage.findFirst({
    where: { id: pageId, shopId },
  });
  if (!existing) return { error: "Page not found." };

  const title =
    input.title !== undefined ? input.title.trim().slice(0, 120) : existing.title;
  if (!title) return { error: "Title is required." };

  let slug = existing.slug;
  if (input.slug !== undefined) {
    slug = normalizePageSlug(input.slug);
    const slugError = validatePageSlug(slug);
    if (slugError) return { error: slugError };
    if (slug !== existing.slug) {
      const taken = await prisma.shopPage.findUnique({
        where: { shopId_slug: { shopId, slug } },
      });
      if (taken) return { error: "A page with that slug already exists." };
    }
  }

  try {
    const row = await prisma.shopPage.update({
      where: { id: pageId },
      data: {
        title,
        slug,
        metaTitle:
          input.metaTitle !== undefined
            ? input.metaTitle?.trim().slice(0, 120) || null
            : existing.metaTitle,
        metaDescription:
          input.metaDescription !== undefined
            ? input.metaDescription?.trim().slice(0, 320) || null
            : existing.metaDescription,
        visible: input.visible ?? existing.visible,
      },
    });
    return { page: toDto(row) };
  } catch {
    return { error: "Could not update page." };
  }
}

export async function deleteShopPage(
  shopId: string,
  pageId: string,
): Promise<{ error?: string }> {
  const existing = await prisma.shopPage.findFirst({
    where: { id: pageId, shopId },
  });
  if (!existing) return { error: "Page not found." };

  try {
    await prisma.shopPage.delete({ where: { id: pageId } });
    return {};
  } catch {
    return { error: "Could not delete page." };
  }
}

export function shopPagePublicPath(slug: string): string {
  return `/pages/${slug}`;
}
