"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { assertAppointmentSlotAvailable } from "@/app/actions/availability";
import {
  computeWeeklySeriesStartTimesByEndDate,
  computeWeeklySeriesStartTimes,
  parseOccurrenceCount,
  parseRecurrenceMode,
  parseWeeklyRecurrenceRangeMode,
} from "@/lib/appointment-recurrence";
import { dateFromYmdTime } from "@/lib/availability";
import {
  ensureShopCustomerMembership,
  getCustomerSession,
} from "@/lib/customer-auth";
import { addDaysYmd } from "@/lib/date-bounds";
import { requireOwnerSession } from "@/lib/owner-auth";
import { prisma } from "@/lib/prisma";
import { formatTimeInputInTimeZone, formatYmdInTimeZone } from "@/lib/timezone";

export type AppointmentFormState = {
  error?: string;
  ok?: boolean;
  /** Set after a successful booking — client is sent here to change or cancel. */
  managePath?: string;
};

export type SeriesScope = "single" | "series";

function hasContactMethod(email: string | null, phone: string | null) {
  return Boolean(email || phone);
}

function parseFlexibleFlag(formData: FormData) {
  return String(formData.get("isFlexible") ?? "") === "on";
}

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

function parseSeriesScope(raw: string): SeriesScope {
  return raw === "series" ? "series" : "single";
}

async function validateSeriesSlots(params: {
  shopId: string;
  stylistId: string;
  serviceId: string;
  startTimes: Date[];
  timeZone: string;
  excludeAppointmentIds?: (string | undefined)[];
}) {
  const { shopId, stylistId, serviceId, startTimes, timeZone, excludeAppointmentIds } = params;

  for (let i = 0; i < startTimes.length; i++) {
    const startAt = startTimes[i];
    const dateYmd = formatYmdInTimeZone(startAt, timeZone);
    const time = formatTimeInputInTimeZone(startAt, timeZone);

    const slotCheck = await assertAppointmentSlotAvailable({
      shopId,
      stylistId,
      serviceId,
      dateYmd,
      time,
      excludeAppointmentId: excludeAppointmentIds?.[i],
    });

    if (!slotCheck.ok) {
      const weekLabel = startTimes.length > 1 ? `Week ${i + 1} is unavailable` : slotCheck.error;
      return { ok: false as const, error: weekLabel };
    }
  }

  return { ok: true as const };
}

export async function createAppointment(
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  const shopSlug = String(formData.get("shopSlug") ?? "").trim();
  const clientName = String(formData.get("clientName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const isFlexible = parseFlexibleFlag(formData);
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const stylistId = String(formData.get("stylistId") ?? "");
  const serviceId = String(formData.get("serviceId") ?? "");
  const recurrenceMode = parseRecurrenceMode(String(formData.get("recurrenceMode") ?? "none"));
  const weeklyRangeMode = parseWeeklyRecurrenceRangeMode(
    String(formData.get("weeklyRangeMode") ?? "count"),
  );
  const occurrenceCountRaw = String(formData.get("occurrenceCount") ?? "");
  const recurrenceEndDate = String(formData.get("recurrenceEndDate") ?? "").trim();

  if (!shopSlug) return { error: "Missing shop." };
  if (!clientName) return { error: "Client name is required." };
  if (!hasContactMethod(email, phone)) return { error: "Add an email or phone number." };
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

  let occurrenceCountForFixedRange: 4 | 8 | 12 | null = null;
  if (recurrenceMode === "weekly") {
    if (weeklyRangeMode === "end_date") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(recurrenceEndDate)) {
        return { error: "Choose a valid recurrence end date." };
      }
      if (recurrenceEndDate < date) {
        return { error: "End date must be on or after the first appointment date." };
      }
    } else {
      occurrenceCountForFixedRange = parseOccurrenceCount(occurrenceCountRaw);
      if (!occurrenceCountForFixedRange) return { error: "Choose how many weeks to repeat." };
    }
  }

  const startAt = dateFromYmdTime(date, time, shop.timezone);
  if (!startAt) return { error: "Invalid date or time." };

  let startTimes: Date[];
  try {
    startTimes =
      recurrenceMode === "weekly"
        ? weeklyRangeMode === "end_date"
          ? computeWeeklySeriesStartTimesByEndDate({
              dateYmd: date,
              time,
              endDateYmd: recurrenceEndDate,
              timeZone: shop.timezone,
              maxOccurrences: 104,
            })
          : computeWeeklySeriesStartTimes({
              dateYmd: date,
              time,
              timeZone: shop.timezone,
              occurrenceCount: occurrenceCountForFixedRange ?? 4,
            })
        : [startAt];
  } catch (error) {
    return {
      error:
        error instanceof Error && error.message
          ? error.message
          : "Could not build recurring schedule.",
    };
  }

  if (recurrenceMode === "weekly" && startTimes.length === 0) {
    return { error: "No weekly appointments fall within that range." };
  }

  const slotCheck = await validateSeriesSlots({
    shopId: shop.id,
    stylistId,
    serviceId,
    startTimes,
    timeZone: shop.timezone,
  });
  if (!slotCheck.ok) return { error: slotCheck.error };

  const customerSession = await getCustomerSession();
  const customerUserId =
    customerSession?.shopId === shop.id ? customerSession.userId : null;
  if (customerUserId) {
    await ensureShopCustomerMembership(shop.id, customerUserId);
  }

  try {
    const firstManageToken = randomBytes(16).toString("hex");

    if (recurrenceMode === "weekly") {
      await prisma.$transaction(async (tx) => {
        const series = await tx.appointmentSeries.create({
          data: {
            shopId: shop.id,
            intervalWeeks: 1,
            occurrenceCount: startTimes.length,
          },
        });

        for (let i = 0; i < startTimes.length; i++) {
          await tx.appointment.create({
            data: {
              shopId: shop.id,
              manageToken: i === 0 ? firstManageToken : randomBytes(16).toString("hex"),
              customerUserId,
              clientName,
              email,
              phone,
              notes,
              isFlexible,
              startAt: startTimes[i],
              stylistId,
              serviceId,
              seriesId: series.id,
              seriesIndex: i,
            },
          });
        }
      });
    } else {
      await prisma.appointment.create({
        data: {
          shopId: shop.id,
          manageToken: firstManageToken,
          customerUserId,
          clientName,
          email,
          phone,
          notes,
          isFlexible,
          startAt,
          stylistId,
          serviceId,
        },
      });
    }

    revalidatePath("/");
    revalidatePath("/admin");
    revalidatePath("/account");
    return {
      ok: true,
      managePath: `/manage/${firstManageToken}`,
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
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const isFlexible = parseFlexibleFlag(formData);
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const stylistId = String(formData.get("stylistId") ?? "");
  const serviceId = String(formData.get("serviceId") ?? "");
  const seriesScope = parseSeriesScope(String(formData.get("seriesScope") ?? "single"));

  if (!shopSlug) return { error: "Missing shop." };
  if (!id) return { error: "Missing appointment." };
  if (!clientName) return { error: "Client name is required." };
  if (!hasContactMethod(email, phone)) return { error: "Add an email or phone number." };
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
    include: { series: true },
  });
  if (!existing) return { error: "Appointment not found in this shop." };

  const okIds = await assertStylistAndServiceBelongToShop(
    shop.id,
    stylistId,
    serviceId,
  );
  if (!okIds) return { error: "Invalid stylist or service for this shop." };

  const startAt = dateFromYmdTime(date, time, shop.timezone);
  if (!startAt) return { error: "Invalid date or time." };

  const applyToSeries = seriesScope === "series" && existing.seriesId;

  if (applyToSeries && existing.seriesId) {
    const seriesAppointments = await prisma.appointment.findMany({
      where: { seriesId: existing.seriesId },
      orderBy: { seriesIndex: "asc" },
      include: { series: true },
    });
    const intervalWeeks = seriesAppointments[0]?.series?.intervalWeeks ?? 1;

    const updatedStarts = seriesAppointments.map((apt) => {
      const index = apt.seriesIndex ?? 0;
      const ymd = addDaysYmd(date, index * intervalWeeks * 7);
      const nextStart = dateFromYmdTime(ymd, time, shop.timezone);
      if (!nextStart) throw new Error("Invalid date");
      return { id: apt.id, startAt: nextStart };
    });

    const slotCheck = await validateSeriesSlots({
      shopId: shop.id,
      stylistId,
      serviceId,
      startTimes: updatedStarts.map((u) => u.startAt),
      timeZone: shop.timezone,
      excludeAppointmentIds: seriesAppointments.map((a) => a.id),
    });
    if (!slotCheck.ok) return { error: slotCheck.error };

    try {
      await prisma.$transaction(
        updatedStarts.map((u) =>
          prisma.appointment.update({
            where: { id: u.id },
            data: {
              clientName,
              email,
              phone,
              notes,
              isFlexible,
              startAt: u.startAt,
              stylistId,
              serviceId,
            },
          }),
        ),
      );
      revalidatePath("/");
      revalidatePath("/admin");
      return { ok: true };
    } catch {
      return { error: "Could not update appointment." };
    }
  }

  const slotCheck = await assertAppointmentSlotAvailable({
    shopId: shop.id,
    stylistId,
    serviceId,
    dateYmd: date,
    time,
    excludeAppointmentId: id,
  });
  if (!slotCheck.ok) return { error: slotCheck.error };

  try {
    await prisma.appointment.update({
      where: { id },
      data: {
        clientName,
        email,
        phone,
        notes,
        isFlexible,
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

export async function deleteAppointment(
  shopSlug: string,
  id: string,
  seriesScope: SeriesScope = "single",
) {
  const shop = await resolveShopFromSlug(shopSlug);
  if (!shop) return;
  try {
    await requireOwnerSession(shop.id);
  } catch {
    return;
  }
  const existing = await prisma.appointment.findFirst({
    where: { id, shopId: shop.id },
    select: { id: true, seriesId: true },
  });
  if (!existing) return;

  if (seriesScope === "series" && existing.seriesId) {
    await prisma.appointment.deleteMany({ where: { seriesId: existing.seriesId } });
    await prisma.appointmentSeries.delete({ where: { id: existing.seriesId } });
  } else {
    await prisma.appointment.delete({ where: { id } });
  }

  revalidatePath("/");
  revalidatePath("/admin");
}

export async function updateAppointmentByToken(
  _prev: AppointmentFormState,
  formData: FormData,
): Promise<AppointmentFormState> {
  const token = String(formData.get("manageToken") ?? "").trim();
  const clientName = String(formData.get("clientName") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim() || null;
  const phone = String(formData.get("phone") ?? "").trim() || null;
  const notes = String(formData.get("notes") ?? "").trim() || null;
  const isFlexible = parseFlexibleFlag(formData);
  const date = String(formData.get("date") ?? "");
  const time = String(formData.get("time") ?? "");
  const stylistId = String(formData.get("stylistId") ?? "");
  const serviceId = String(formData.get("serviceId") ?? "");

  if (!token) return { error: "Invalid booking link." };
  if (!clientName) return { error: "Your name is required." };
  if (!hasContactMethod(email, phone)) return { error: "Add an email or phone number." };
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
        email,
        phone,
        notes,
        isFlexible,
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
