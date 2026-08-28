import { del, put } from "@vercel/blob";
import { prisma } from "@/lib/prisma";
import type { ThemeSettings } from "@/lib/storefront-theme";

const MAX_UPLOAD_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/** Portable reference to a shop media library file (resolved at render time). */
export const SHOP_MEDIA_REF_PREFIX = "shop-media:";

export type MediaAssetDto = {
  id: string;
  url: string;
  pathname: string;
  contentType: string | null;
  sizeBytes: number | null;
  alt: string | null;
  filename: string | null;
  createdAt: string;
};

export type ShopMediaLookup = Map<string, string>;

export function isShopMediaRef(value: unknown): value is string {
  return typeof value === "string" && value.startsWith(SHOP_MEDIA_REF_PREFIX);
}

export function toShopMediaRef(filename: string): string {
  const name = filename.replace(/^\/+/, "").trim();
  return `${SHOP_MEDIA_REF_PREFIX}${name}`;
}

export function shopMediaRefFilename(ref: string): string {
  return ref.slice(SHOP_MEDIA_REF_PREFIX.length).trim();
}

export function mediaRefFromAsset(asset: {
  filename: string | null;
  pathname: string;
}): string {
  const fromName = asset.filename?.trim();
  if (fromName) return toShopMediaRef(fromName);
  const base = asset.pathname.split("/").pop()?.trim();
  return toShopMediaRef(base || "image");
}

export function assetMatchesMediaValue(
  asset: MediaAssetDto,
  value: string | null | undefined,
): boolean {
  if (!value?.trim()) return false;
  if (isShopMediaRef(value)) {
    const key = shopMediaRefFilename(value).toLowerCase();
    const filename = asset.filename?.toLowerCase();
    const base = asset.pathname.split("/").pop()?.toLowerCase();
    return filename === key || base === key;
  }
  return value.trim() === asset.url;
}

export function resolveMediaValue(
  value: string | null | undefined,
  lookup: ShopMediaLookup,
): string | null {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  if (!isShopMediaRef(trimmed)) return trimmed;
  return lookup.get(shopMediaRefFilename(trimmed).toLowerCase()) ?? null;
}

export function resolveMediaRefsInObject(
  values: Record<string, unknown>,
  lookup: ShopMediaLookup,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(values)) {
    if (typeof value === "string") {
      out[key] = resolveMediaValue(value, lookup) ?? "";
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function resolveThemeMediaFields(
  theme: ThemeSettings,
  lookup: ShopMediaLookup,
): ThemeSettings {
  return {
    ...theme,
    logoUrl: resolveMediaValue(theme.logoUrl, lookup),
    faviconUrl: resolveMediaValue(theme.faviconUrl, lookup),
    heroImageUrl: resolveMediaValue(theme.heroImageUrl, lookup),
  };
}

export function mediaValueToRefOrUrl(
  value: string | null | undefined,
  assets: MediaAssetDto[],
): string | null {
  if (!value?.trim()) return null;
  const trimmed = value.trim();
  if (isShopMediaRef(trimmed)) return trimmed;
  const asset = assets.find((row) => row.url === trimmed);
  if (asset) return mediaRefFromAsset(asset);
  return trimmed;
}

export async function buildShopMediaLookup(shopId: string): Promise<ShopMediaLookup> {
  const rows = await prisma.shopMediaAsset.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
  });
  const lookup: ShopMediaLookup = new Map();
  for (const row of rows) {
    if (row.filename) {
      lookup.set(row.filename.toLowerCase(), row.url);
    }
    const base = row.pathname.split("/").pop();
    if (base) lookup.set(base.toLowerCase(), row.url);
  }
  return lookup;
}

function contentTypeForFilename(filename: string): string | null {
  const ext = filename.split(".").pop()?.toLowerCase();
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "png":
      return "image/png";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    default:
      return null;
  }
}

export function isThemePackageImageFilename(filename: string): boolean {
  return contentTypeForFilename(filename) !== null;
}

function blobConfigured() {
  return Boolean(process.env.BLOB_READ_WRITE_TOKEN || process.env.BLOB_STORE_ID);
}

async function replaceExistingThemeAsset(shopId: string, filename: string) {
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "image";
  const pathname = `shops/${shopId}/theme/${safeName}`;
  const existing = await prisma.shopMediaAsset.findFirst({
    where: {
      shopId,
      OR: [{ pathname }, { filename: safeName }],
    },
  });
  if (!existing) return pathname;

  try {
    await del(existing.url);
  } catch {
    // Blob may already be gone.
  }
  await prisma.shopMediaAsset.delete({ where: { id: existing.id } });
  return pathname;
}

/** Import a theme package asset into the shop media library. */
export async function importThemeMediaAsset(
  shopId: string,
  filename: string,
  bytes: Buffer,
  contentType?: string | null,
): Promise<{ asset?: MediaAssetDto; error?: string }> {
  if (bytes.length === 0) return { error: "Empty file." };
  if (bytes.length > MAX_UPLOAD_BYTES) {
    return { error: "Image must be 8MB or smaller." };
  }

  const resolvedType = contentType || contentTypeForFilename(filename);
  if (!resolvedType || !ALLOWED_TYPES.has(resolvedType)) {
    return { error: "Use a JPEG, PNG, WebP, or GIF image." };
  }

  if (!blobConfigured()) {
    return {
      error:
        "Media uploads are not configured. Add a Vercel Blob store and BLOB_READ_WRITE_TOKEN.",
    };
  }

  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "image";

  try {
    const pathname = await replaceExistingThemeAsset(shopId, safeName);
    const blob = await put(pathname, bytes, {
      access: "public",
      addRandomSuffix: false,
      contentType: resolvedType,
    });

    const row = await prisma.shopMediaAsset.create({
      data: {
        shopId,
        url: blob.url,
        pathname: blob.pathname,
        contentType: resolvedType,
        sizeBytes: bytes.length,
        filename: safeName,
      },
    });
    return { asset: toDto(row) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return { error: message };
  }
}

function toDto(row: {
  id: string;
  url: string;
  pathname: string;
  contentType: string | null;
  sizeBytes: number | null;
  alt: string | null;
  filename: string | null;
  createdAt: Date;
}): MediaAssetDto {
  return {
    id: row.id,
    url: row.url,
    pathname: row.pathname,
    contentType: row.contentType,
    sizeBytes: row.sizeBytes,
    alt: row.alt,
    filename: row.filename,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function listShopMediaAssets(shopId: string): Promise<MediaAssetDto[]> {
  const rows = await prisma.shopMediaAsset.findMany({
    where: { shopId },
    orderBy: { createdAt: "desc" },
    take: 100,
  });
  return rows.map(toDto);
}

export async function uploadShopMediaAsset(
  shopId: string,
  file: File,
  options?: { filename?: string },
): Promise<{ asset?: MediaAssetDto; error?: string }> {
  if (!file || !(file instanceof File) || file.size === 0) {
    return { error: "Choose an image to upload." };
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return { error: "Image must be 8MB or smaller." };
  }
  const contentType = file.type || "application/octet-stream";
  if (!ALLOWED_TYPES.has(contentType)) {
    return { error: "Use a JPEG, PNG, WebP, or GIF image." };
  }

  if (!blobConfigured()) {
    return {
      error:
        "Media uploads are not configured. Add a Vercel Blob store and BLOB_READ_WRITE_TOKEN.",
    };
  }

  const preferredName = options?.filename?.trim();
  if (preferredName) {
    const bytes = Buffer.from(await file.arrayBuffer());
    return importThemeMediaAsset(shopId, preferredName, bytes, contentType);
  }

  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80) || "image";
  const displayName = file.name.trim().slice(0, 120) || safeName;
  const pathname = `shops/${shopId}/${Date.now()}-${safeName}`;

  try {
    const blob = await put(pathname, file, {
      access: "public",
      addRandomSuffix: true,
      contentType,
    });

    const row = await prisma.shopMediaAsset.create({
      data: {
        shopId,
        url: blob.url,
        pathname: blob.pathname,
        contentType,
        sizeBytes: file.size,
        filename: displayName,
      },
    });
    return { asset: toDto(row) };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Upload failed.";
    return { error: message };
  }
}

export async function deleteShopMediaAsset(
  shopId: string,
  assetId: string,
): Promise<{ ok?: boolean; error?: string }> {
  const asset = await prisma.shopMediaAsset.findFirst({
    where: { id: assetId, shopId },
  });
  if (!asset) return { error: "Asset not found." };

  try {
    await del(asset.url);
  } catch {
    // Still remove DB row if blob is already gone.
  }

  await prisma.shopMediaAsset.delete({ where: { id: asset.id } });
  return { ok: true };
}
