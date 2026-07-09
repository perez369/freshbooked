"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireOwnerSession } from "@/lib/owner-auth";
import { resolveRequestContext } from "@/lib/request-context";
import { parseServicesLayout } from "@/lib/services-layout";

export type ServiceFormState = {
  error?: string;
  ok?: boolean;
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

function revalidateServicePaths() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/services");
  revalidatePath("/admin/book");
  revalidatePath("/admin/schedule");
}

function parseDurationMinutes(raw: string): number | null {
  const value = Number.parseInt(raw, 10);
  if (!Number.isFinite(value) || value < 1 || value > 24 * 60) return null;
  return value;
}

function parsePriceCents(raw: string): number | null {
  const trimmed = raw.trim().replace(/^\$/, "");
  if (!trimmed) return null;
  const dollars = Number.parseFloat(trimmed);
  if (!Number.isFinite(dollars) || dollars < 0) return null;
  return Math.round(dollars * 100);
}

function parseImageUrl(raw: string): string | null {
  const value = raw.trim();
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return value;
  } catch {
    return null;
  }
}

export async function updateServicesLayout(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const servicesLayout = parseServicesLayout(String(formData.get("servicesLayout") ?? ""));

  try {
    await prisma.shop.update({
      where: { id: shopId },
      data: { servicesLayout },
    });
    revalidateServicePaths();
    return { ok: true };
  } catch {
    return { error: "Could not save layout." };
  }
}

export async function addService(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const name = String(formData.get("name") ?? "").trim();
  const durationMinutes = parseDurationMinutes(String(formData.get("durationMinutes") ?? ""));
  const priceCents = parsePriceCents(String(formData.get("price") ?? ""));
  const imageUrlRaw = String(formData.get("imageUrl") ?? "");
  const imageUrl = imageUrlRaw.trim() ? parseImageUrl(imageUrlRaw) : null;

  if (!name) return { error: "Service name is required." };
  if (durationMinutes === null) return { error: "Enter a valid duration in minutes." };
  if (priceCents === null) return { error: "Enter a valid price." };
  if (imageUrlRaw.trim() && imageUrl === null) {
    return { error: "Enter a valid image URL (http or https)." };
  }

  try {
    await prisma.service.create({
      data: { shopId, name, durationMinutes, priceCents, imageUrl },
    });
    revalidateServicePaths();
    return { ok: true };
  } catch {
    return { error: "Could not add service." };
  }
}

export async function updateService(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  const name = String(formData.get("name") ?? "").trim();
  const durationMinutes = parseDurationMinutes(String(formData.get("durationMinutes") ?? ""));
  const priceCents = parsePriceCents(String(formData.get("price") ?? ""));
  const imageUrlRaw = String(formData.get("imageUrl") ?? "");
  const imageUrl = imageUrlRaw.trim() ? parseImageUrl(imageUrlRaw) : null;

  if (!id || !name) return { error: "Service name is required." };
  if (durationMinutes === null) return { error: "Enter a valid duration in minutes." };
  if (priceCents === null) return { error: "Enter a valid price." };
  if (imageUrlRaw.trim() && imageUrl === null) {
    return { error: "Enter a valid image URL (http or https)." };
  }

  const service = await prisma.service.findFirst({ where: { id, shopId } });
  if (!service) return { error: "Service not found." };

  try {
    await prisma.service.update({
      where: { id },
      data: { name, durationMinutes, priceCents, imageUrl },
    });
    revalidateServicePaths();
    return { ok: true };
  } catch {
    return { error: "Could not update service." };
  }
}

export async function deleteService(
  _prev: ServiceFormState,
  formData: FormData,
): Promise<ServiceFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing service." };

  const service = await prisma.service.findFirst({
    where: { id, shopId },
    include: { _count: { select: { appointments: true } } },
  });
  if (!service) return { error: "Service not found." };

  if (service._count.appointments > 0) {
    return {
      error: `This service has ${service._count.appointments} appointment${service._count.appointments === 1 ? "" : "s"} and cannot be removed.`,
    };
  }

  try {
    await prisma.service.delete({ where: { id } });
    revalidateServicePaths();
    return { ok: true };
  } catch {
    return { error: "Could not remove service." };
  }
}
