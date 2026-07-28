"use server";

import { revalidatePath } from "next/cache";
import {
  computeAvailableSlots,
  dateFromYmdTime,
  appointmentsOverlap,
  timeToMinutes,
  DAY_LABELS,
} from "@/lib/availability";
import { formatTimeInputInTimeZone, formatYmdInTimeZone } from "@/lib/timezone";
import {
  ensureDefaultShopAvailability,
  getShopAvailability,
  getStylistAppointmentsForDay,
} from "@/lib/availability-db";
import { requireOwnerSession } from "@/lib/owner-auth";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";

export type AvailabilityFormState = {
  error?: string;
  ok?: boolean;
};

export type AvailableSlotsResult = {
  slots: string[];
  slotOptions: { time: string; isFlexible: boolean }[];
  error?: string;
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

export async function getAvailabilityForAdmin(shopId: string) {
  return getShopAvailability(shopId);
}

export async function saveShopAvailability(
  _prev: AvailabilityFormState,
  formData: FormData,
): Promise<AvailabilityFormState> {
  const shopId = await getAuthedShopId();
  if (!shopId) return { error: "Sign in required." };

  const updates: {
    dayOfWeek: number;
    enabled: boolean;
    startMinutes: number;
    endMinutes: number;
  }[] = [];

  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek += 1) {
    const enabled = formData.get(`enabled_${dayOfWeek}`) === "on";

    if (!enabled) {
      updates.push({
        dayOfWeek,
        enabled: false,
        startMinutes: 9 * 60,
        endMinutes: 17 * 60,
      });
      continue;
    }

    const start = timeToMinutes(String(formData.get(`start_${dayOfWeek}`) ?? ""));
    const end = timeToMinutes(String(formData.get(`end_${dayOfWeek}`) ?? ""));

    if (start === null || end === null) {
      return { error: `Enter valid hours for ${DAY_LABELS[dayOfWeek]}.` };
    }
    if (end <= start) {
      return { error: `${DAY_LABELS[dayOfWeek]} close time must be after open time.` };
    }

    updates.push({
      dayOfWeek,
      enabled: true,
      startMinutes: start,
      endMinutes: end,
    });
  }

  try {
    await ensureDefaultShopAvailability(shopId);
    await prisma.$transaction(
      updates.map((day) =>
        prisma.shopAvailability.update({
          where: { shopId_dayOfWeek: { shopId, dayOfWeek: day.dayOfWeek } },
          data: {
            enabled: day.enabled,
            startMinutes: day.startMinutes,
            endMinutes: day.endMinutes,
          },
        }),
      ),
    );
    revalidatePath("/admin/availability");
    revalidatePath("/");
    return { ok: true };
  } catch {
    return { error: "Could not save availability." };
  }
}

export async function getAvailableAppointmentSlots(params: {
  shopSlug: string;
  stylistId: string;
  serviceId: string;
  dateYmd: string;
  excludeAppointmentId?: string;
}): Promise<AvailableSlotsResult> {
  const { shopSlug, stylistId, serviceId, dateYmd, excludeAppointmentId } = params;

  const shop = await prisma.shop.findUnique({
    where: { slug: shopSlug },
    select: { id: true, timezone: true },
  });
  if (!shop) return { slots: [], slotOptions: [], error: "Shop not found." };

  const timeZone = shop.timezone;

  const [service, stylist, shopHours, appointments] = await Promise.all([
    prisma.service.findFirst({
      where: { id: serviceId, shopId: shop.id },
      select: { durationMinutes: true },
    }),
    prisma.stylist.findFirst({
      where: { id: stylistId, shopId: shop.id, active: true },
      select: { id: true },
    }),
    getShopAvailability(shop.id),
    getStylistAppointmentsForDay(
      shop.id,
      stylistId,
      dateYmd,
      excludeAppointmentId,
      timeZone,
    ),
  ]);

  if (!service || !stylist) return { slots: [], slotOptions: [], error: "Invalid stylist or service." };

  const hardAppointments = appointments.filter((apt) => !apt.isFlexible);
  const flexibleAppointments = appointments.filter((apt) => apt.isFlexible);

  const hardAvailableSlots = computeAvailableSlots({
    dateYmd,
    serviceDurationMinutes: service.durationMinutes,
    shopHours,
    timeZone,
    existingAppointments: hardAppointments.map((apt) => ({
      startAt: apt.startAt,
      durationMinutes: apt.service.durationMinutes,
    })),
  });

  const hardAvailableSet = new Set(hardAvailableSlots);
  const slotOptionsByTime = new Map<string, { time: string; isFlexible: boolean }>();

  // Normal slots: available and not overlapping a flexible hold.
  for (const time of hardAvailableSlots) {
    const slotStartAt = dateFromYmdTime(dateYmd, time, timeZone);
    if (!slotStartAt) continue;
    const overlapsFlexible = flexibleAppointments.some((apt) =>
      appointmentsOverlap(
        slotStartAt,
        service.durationMinutes,
        apt.startAt,
        apt.service.durationMinutes,
      ),
    );
    if (!overlapsFlexible) {
      slotOptionsByTime.set(time, { time, isFlexible: false });
    }
  }

  // Waitlist slots: only the flexible appointment's exact start time.
  for (const apt of flexibleAppointments) {
    if (!apt.email) continue;
    if (apt.service.durationMinutes < service.durationMinutes) continue;
    if (formatYmdInTimeZone(apt.startAt, timeZone) !== dateYmd) continue;
    const time = formatTimeInputInTimeZone(apt.startAt, timeZone);
    if (!hardAvailableSet.has(time)) continue;
    slotOptionsByTime.set(time, { time, isFlexible: true });
  }

  const slotOptions = Array.from(slotOptionsByTime.values()).sort((a, b) =>
    a.time.localeCompare(b.time),
  );
  const slots = slotOptions.map((slot) => slot.time);

  return { slots, slotOptions };
}

export async function assertAppointmentSlotAvailable(params: {
  shopId: string;
  stylistId: string;
  serviceId: string;
  dateYmd: string;
  time: string;
  excludeAppointmentId?: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const { shopId, stylistId, serviceId, dateYmd, time, excludeAppointmentId } = params;

  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: { slug: true, timezone: true },
  });
  if (!shop) return { ok: false, error: "Shop not found." };

  const startAt = dateFromYmdTime(dateYmd, time, shop.timezone);
  if (!startAt) return { ok: false, error: "Invalid date or time." };

  const { slots, error } = await getAvailableAppointmentSlots({
    shopSlug: shop.slug,
    stylistId,
    serviceId,
    dateYmd,
    excludeAppointmentId,
  });

  if (error) return { ok: false, error };
  if (!slots.includes(time)) {
    return { ok: false, error: "That time is no longer available. Please pick another slot." };
  }

  const service = await prisma.service.findFirst({
    where: { id: serviceId, shopId },
    select: { durationMinutes: true },
  });
  if (!service) return { ok: false, error: "Invalid service." };

  const dayAppointments = await getStylistAppointmentsForDay(
    shopId,
    stylistId,
    dateYmd,
    excludeAppointmentId,
    shop.timezone,
  );
  const conflict = dayAppointments.some((apt) =>
    !apt.isFlexible &&
    appointmentsOverlap(startAt, service.durationMinutes, apt.startAt, apt.service.durationMinutes),
  );
  if (conflict) {
    return { ok: false, error: "That time conflicts with another appointment." };
  }

  return { ok: true };
}
