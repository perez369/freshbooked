"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import {
  deleteShopMediaAsset,
  listShopMediaAssets,
  uploadShopMediaAsset,
  type MediaAssetDto,
} from "@/lib/shop-media";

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

export async function listMediaLibrary(): Promise<{
  assets: MediaAssetDto[];
  error?: string;
}> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { assets: [], error: "Sign in required." };
  const assets = await listShopMediaAssets(shopId);
  return { assets };
}

function revalidateMediaPaths() {
  revalidatePath("/admin/storefront");
  revalidatePath("/admin/storefront/blocks");
  revalidatePath("/admin/storefront/code");
}

export async function uploadMediaLibraryAsset(formData: FormData): Promise<{
  asset?: MediaAssetDto;
  error?: string;
}> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const file = formData.get("file");
  if (!(file instanceof File)) return { error: "Choose an image to upload." };

  const preferredFilename = String(formData.get("preferredFilename") ?? "").trim() || undefined;
  const result = await uploadShopMediaAsset(shopId, file, {
    filename: preferredFilename,
  });
  if (result.asset) {
    revalidateMediaPaths();
  }
  return result;
}

export async function deleteMediaLibraryAsset(assetId: string): Promise<{
  ok?: boolean;
  error?: string;
}> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };
  const result = await deleteShopMediaAsset(shopId, assetId);
  if (result.ok) {
    revalidateMediaPaths();
  }
  return result;
}
