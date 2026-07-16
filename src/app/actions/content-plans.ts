"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOwnerSession } from "@/lib/owner-auth";
import { isContentCreatorMerchant, parsePlanInterval } from "@/lib/merchant-types";
import { resolveRequestContext } from "@/lib/request-context";

export type ContentPlanFormState = {
  error?: string;
  ok?: boolean;
};

async function getAuthedContentCreatorShopId(): Promise<string | null> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return null;
  if (!isContentCreatorMerchant(ctx.shop.merchantType)) return null;

  try {
    await requireOwnerSession(ctx.shop.id);
    return ctx.shop.id;
  } catch {
    return null;
  }
}

function revalidatePlanPaths() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/plans");
  revalidatePath("/admin/content");
  revalidatePath("/admin/storefront/layout");
}

function parsePriceCents(raw: string): number | null {
  const trimmed = raw.trim().replace(/^\$/, "");
  if (!trimmed) return null;
  const dollars = Number.parseFloat(trimmed);
  if (!Number.isFinite(dollars) || dollars < 0) return null;
  return Math.round(dollars * 100);
}

function parseFeatures(raw: string): string | null {
  const value = raw.trim();
  return value || null;
}

export async function addContentPlan(
  _prev: ContentPlanFormState,
  formData: FormData,
): Promise<ContentPlanFormState> {
  const shopId = await getAuthedContentCreatorShopId();
  if (!shopId) return { error: "Sign in required." };

  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const features = parseFeatures(String(formData.get("features") ?? ""));
  const priceCents = parsePriceCents(String(formData.get("price") ?? ""));
  const interval = parsePlanInterval(String(formData.get("interval") ?? "month"));

  if (!name) return { error: "Plan name is required." };
  if (priceCents === null) return { error: "Enter a valid price." };

  const maxOrder = await prisma.contentPlan.aggregate({
    where: { shopId },
    _max: { sortOrder: true },
  });
  const sortOrder = (maxOrder._max.sortOrder ?? -1) + 1;

  try {
    await prisma.contentPlan.create({
      data: {
        shopId,
        name,
        description,
        features,
        priceCents,
        interval,
        sortOrder,
        active: true,
      },
    });
    revalidatePlanPaths();
    return { ok: true };
  } catch {
    return { error: "Could not add plan." };
  }
}

export async function updateContentPlan(
  _prev: ContentPlanFormState,
  formData: FormData,
): Promise<ContentPlanFormState> {
  const shopId = await getAuthedContentCreatorShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const features = parseFeatures(String(formData.get("features") ?? ""));
  const priceCents = parsePriceCents(String(formData.get("price") ?? ""));
  const interval = parsePlanInterval(String(formData.get("interval") ?? "month"));
  const active = formData.get("active") === "true";

  if (!id) return { error: "Missing plan." };
  if (!name) return { error: "Plan name is required." };
  if (priceCents === null) return { error: "Enter a valid price." };

  const plan = await prisma.contentPlan.findFirst({ where: { id, shopId } });
  if (!plan) return { error: "Plan not found." };

  try {
    await prisma.contentPlan.update({
      where: { id },
      data: {
        name,
        description,
        features,
        priceCents,
        interval,
        active,
      },
    });
    revalidatePlanPaths();
    return { ok: true };
  } catch {
    return { error: "Could not update plan." };
  }
}

export async function deleteContentPlan(
  _prev: ContentPlanFormState,
  formData: FormData,
): Promise<ContentPlanFormState> {
  const shopId = await getAuthedContentCreatorShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing plan." };

  const plan = await prisma.contentPlan.findFirst({ where: { id, shopId } });
  if (!plan) return { error: "Plan not found." };

  try {
    await prisma.shopContentBlock.updateMany({
      where: { shopId, requiredPlanId: id },
      data: { requiredPlanId: null },
    });
    await prisma.contentPlan.delete({ where: { id } });
    revalidatePlanPaths();
    return { ok: true };
  } catch {
    return { error: "Could not delete plan." };
  }
}
