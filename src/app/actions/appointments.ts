"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { assertAppointmentSlotAvailable } from "@/app/actions/availability";
import { dateFromYmdTime } from "@/lib/availability";
import {
  ensureShopCustomerMembership,
  getCustomerSession,
} from "@/lib/customer-auth";
import { requireOwnerSession } from "@/lib/owner-auth";
import { prisma } from "@/lib/prisma";

export type AppointmentFormState = {
  error?: string;
  ok?: boolean;
  /** Set after a successful booking — client is sent here to change or cancel. */
  managePath?: string;
};

async function resolveShopFromSlug(slug: string) {
  const shop = await prisma.shop.findUnique({ where: { slug } });
  return shop;
}

async function assertStylistAndServiceBelongToShop(
  shopId: string,
  stylistId: string,
  serviceId: string,
) {
  const [stylist, service] = await Promise.all([
    prisma.stylist.findFirst({ where: { id: stylistId, shopId } }),
    prisma.service.findFirst({ where: { id: serviceId, shopId } }),
  ]);
  return Boolean(stylist && service);
}

export async function createAppointment(
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  const shopSlug = String(formData.get("shopSlug") ?? "").trim();
  const clientName = String(formData.get("clientName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const stylistId = String(formData.get("stylistId") ?? "");
  const serviceId = String(formData.get("serviceId") ?? "");

  if (!shopSlug) return { error: "Missing shop." };
  if (!clientName) return { error: "Client name is required." };
  if (!date || !time) return { error: "Date and time are required." };
  if (!stylistId || !serviceId) return { error: "Pick a stylist and a service." };

  const shop = await resolveShopFromSlug(shopSlug);
  if (!shop) return { error: "Shop not found." };

  const okIds = await assertStylistAndServiceBelongToShop(
    shop.id,
    stylistId,
    serviceId,
  );
  if (!okIds) return { error: "Invalid stylist or service for this shop." };

  const slotCheck = await assertAppointmentSlotAvailable({
    shopId: shop.id,
    stylistId,
    serviceId,
    dateYmd: date,
    time,
  });
  if (!slotCheck.ok) return { error: slotCheck.error };

  const startAt = dateFromYmdTime(date, time, shop.timezone);
  if (!startAt) return { error: "Invalid date or time." };

  const manageToken = randomBytes(16).toString("hex");

  const customerSession = await getCustomerSession();
  const customerUserId =
    customerSession?.shopId === shop.id ? customerSession.userId : null;
  if (customerUserId) {
    await ensureShopCustomerMembership(shop.id, customerUserId);
  }

  try {
    const created = await prisma.appointment.create({
      data: {
        shopId: shop.id,
        manageToken,
        customerUserId,
        clientName,
        phone,
        notes,
        startAt,
        stylistId,
        serviceId,
      },
      select: { manageToken: true },
    });
    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/account");
    return {
      ok: true,
      managePath: `/manage/${created.manageToken}`,
    };
  } catch {
    return { error: "Could not save appointment." };
  }
}

export async function updateAppointment(
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  const shopSlug = String(formData.get("shopSlug") ?? "").trim();
  const id = String(formData.get("id") ?? "");
  const clientName = String(formData.get("clientName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const stylistId = String(formData.get("stylistId") ?? "");
  const serviceId = String(formData.get("serviceId") ?? "");

  if (!shopSlug) return { error: "Missing shop." };
  if (!id) return { error: "Missing appointment." };
  if (!clientName) return { error: "Client name is required." };
  if (!date || !time) return { error: "Date and time are required." };
  if (!stylistId || !serviceId) return { error: "Pick a stylist and a service." };

  const shop = await resolveShopFromSlug(shopSlug);
  if (!shop) return { error: "Shop not found." };

  try {
    await requireOwnerSession(shop.id);
  } catch {
    return { error: "Sign in as the shop owner to manage appointments." };
  }

  const existing = await prisma.appointment.findFirst({
    where: { id, shopId: shop.id },
  });
  if (!existing) return { error: "Appointment not found in this shop." };

  const okIds = await assertStylistAndServiceBelongToShop(
    shop.id,
    stylistId,
    serviceId,
  );
  if (!okIds) return { error: "Invalid stylist or service for this shop." };

  const slotCheck = await assertAppointmentSlotAvailable({
    shopId: shop.id,
    stylistId,
    serviceId,
    dateYmd: date,
    time,
    excludeAppointmentId: id,
  });
  if (!slotCheck.ok) return { error: slotCheck.error };

  const startAt = dateFromYmdTime(date, time, shop.timezone);
  if (!startAt) return { error: "Invalid date or time." };

  try {
    await prisma.appointment.update({
      where: { id },
      data: {
        clientName,
        phone,
        notes,
        startAt,
        stylistId,
        serviceId,
      },
    });
    revalidatePath("/");
    revalidatePath("/admin");
    return { ok: true };
  } catch {
    return { error: "Could not update appointment." };
  }
}

export async function deleteAppointment(shopSlug: string, id: string) {
  const shop = await resolveShopFromSlug(shopSlug);
  if (!shop) return;
  try {
    await requireOwnerSession(shop.id);
  } catch {
    return;
  }
  const existing = await prisma.appointment.findFirst({
    where: { id, shopId: shop.id },
  });
  if (!existing) return;
  await prisma.appointment.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/admin");
}

export async function updateAppointmentByToken(
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  const token = String(formData.get("manageToken") ?? "").trim();
  const clientName = String(formData.get("clientName") ?? "").trim();
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const stylistId = String(formData.get("stylistId") ?? "");
  const serviceId = String(formData.get("serviceId") ?? "");

  if (!token) return { error: "Invalid booking link." };
  if (!clientName) return { error: "Your name is required." };
  if (!date || !time) return { error: "Date and time are required." };
  if (!stylistId || !serviceId) return { error: "Pick a stylist and a service." };

  const existing = await prisma.appointment.findUnique({
    where: { manageToken: token },
    select: {
      id: true,
      shopId: true,
      shop: { select: { slug: true, timezone: true } },
    },
  });
  if (!existing) return { error: "We couldn't find that reservation." };

  const okIds = await assertStylistAndServiceBelongToShop(
    existing.shopId,
    stylistId,
    serviceId,
  );
  if (!okIds) return { error: "Invalid stylist or service." };

  const slotCheck = await assertAppointmentSlotAvailable({
    shopId: existing.shopId,
    stylistId,
    serviceId,
    dateYmd: date,
    time,
    excludeAppointmentId: existing.id,
  });
  if (!slotCheck.ok) return { error: slotCheck.error };

  const startAt = dateFromYmdTime(date, time, existing.shop.timezone);
  if (!startAt) return { error: "Invalid date or time." };

  try {
    await prisma.appointment.update({
      where: { id: existing.id },
      data: {
        clientName,
        phone,
        notes,
        startAt,
        stylistId,
        serviceId,
      },
    });
    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath(`/manage/${token}`);
    return { ok: true };
  } catch {
    return { error: "Could not update booking." };
  }
}

export async function deleteAppointmentByToken(token: string) {
  const existing = await prisma.appointment.findUnique({
    where: { manageToken: token },
    select: { id: true },
  });
  if (!existing) return;
  await prisma.appointment.delete({ where: { id: existing.id } });
  revalidatePath("/");
  revalidatePath("/admin");
}
