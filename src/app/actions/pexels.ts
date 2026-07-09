"use server";

import { requireOwnerSession } from "@/lib/owner-auth";
import { searchPexelsPhotos, type PexelsPhotoResult } from "@/lib/pexels";
import { resolveRequestContext } from "@/lib/request-context";

export type PexelsSearchState = {
  photos: PexelsPhotoResult[];
  error?: string;
};

async function requireAuthedOwner(): Promise<boolean> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return false;

  try {
    await requireOwnerSession(ctx.shop.id);
    return true;
  } catch {
    return false;
  }
}

export async function searchServicePhotos(query: string): Promise<PexelsSearchState> {
  if (!(await requireAuthedOwner())) {
    return { photos: [], error: "Sign in required." };
  }

  return searchPexelsPhotos(query);
}
