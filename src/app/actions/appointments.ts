"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import {
  assertAppointmentSlotAvailable,
  getAvailableAppointmentSlots,
} from "@/app/actions/availability";
import { createWaitlistRequest } from "@/app/actions/waitlist";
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
import { normalizeEmail } from "@/lib/platform-auth";
import { prisma } from "@/lib/prisma";
import { formatTimeInputInTimeZone, formatYmdInTimeZone } from "@/lib/timezone";

export type AppointmentFormState = {
  error?: string;
  ok?: boolean;
  /** Set after a successful booking — client is sent here to change or cancel. */
  managePath?: string;
  notice?: string;
};

export type SeriesScope = "single" | "series";

function hasContactMethod(email: string | null, phone: string | null) {
  return Boolean(email || phone);
}

function parseFlexibleFlag(formData: FormData) {
  return String(formData.get("isFlexible") ?? "") === "on";
}

async function assertUniqueCustomerContactInShop(params: {
  shopId: string;
  userId?: string | null;
  email: string | null;
  phone: string | null;
}) {
  const { shopId, userId = null, email, phone } = params;
  const [byEmail, byPhone] = await Promise.all([
    email
      ? prisma.shopCustomerMembership.findFirst({
          where: {
            shopId,
            customerEmail: email,
            ...(userId ? { userId: { not: userId } } : {}),
          },
          select: { id: true, userId: true },
        })
      : Promise.resolve(null),
    phone
      ? prisma.shopCustomerMembership.findFirst({
          where: {
            shopId,
            customerPhone: phone,
            ...(userId ? { userId: { not: userId } } : {}),
          },
          select: { id: true, userId: true },
        })
      : Promise.resolve(null),
  ]);

  if (byEmail && byPhone && byEmail.userId !== byPhone.userId) {
    return { ok: false as const, error: "Email and phone belong to different customers in this shop." };
  }

  if (userId && (byEmail || byPhone)) {
    return {
      ok: false as const,
      error: "That email or phone is already used by another customer in this shop.",
    };
  }
  return { ok: true as const };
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
  const emailRaw = String(formData.get("email") ?? "").trim() || null;
  const email = emailRaw ? normalizeEmail(emailRaw) : null;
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

  const smsConsent = String(formData.get("smsConsent") ?? "") === "on";
  const smsConsentRequired = String(formData.get("smsConsentRequired") ?? "") === "on";

  if (!shopSlug) return { error: "Missing shop." };
  if (!clientName) return { error: "Client name is required." };
  if (!hasContactMethod(email, phone)) return { error: "Add an email or phone number." };
  if (smsConsentRequired && phone && !smsConsent) {
    return { error: "Please consent to SMS messages when providing a phone number." };
  }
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

  const available = await getAvailableAppointmentSlots({
    shopSlug,
    stylistId,
    serviceId,
    dateYmd: date,
  });
  if (available.error) return { error: available.error };
  const selectedSlot = available.slotOptions.find((slot) => slot.time === time);
  if (!selectedSlot) {
    return { error: "That time is no longer available. Please pick another slot." };
  }

  if (selectedSlot.isFlexible) {
    if (!email) {
      return { error: "Waitlist requests require an email so we can notify you." };
    }
    if (recurrenceMode === "weekly") {
      return { error: "Waitlist slots are only available for one-time appointments." };
    }

    const requestedService = await prisma.service.findFirst({
      where: { id: serviceId, shopId: shop.id },
      select: { durationMinutes: true },
    });
    if (!requestedService) return { error: "Invalid service." };

    const sourceAppointment = await prisma.appointment.findFirst({
      where: {
        shopId: shop.id,
        stylistId,
        startAt,
        isFlexible: true,
        email: { not: null },
        service: { durationMinutes: { gte: requestedService.durationMinutes } },
      },
      include: {
        service: { select: { durationMinutes: true } },
      },
      orderBy: { createdAt: "asc" },
    });
    if (!sourceAppointment) {
      return { error: "That waitlist slot is no longer available." };
    }

    await createWaitlistRequest({
      shopId: shop.id,
      shopSlug: shop.slug,
      shopName: shop.name,
      shopTimeZone: shop.timezone,
      sourceAppointmentId: sourceAppointment.id,
      requesterName: clientName,
      requesterEmail: email,
      requesterPhone: phone,
      requesterNotes: notes,
      serviceId,
      stylistId,
      startAt,
    });

    return {
      ok: true,
      notice: "Waitlist request sent. You will be notified by email if it is approved.",
    };
  }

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
  const uniqueContact = await assertUniqueCustomerContactInShop({
    shopId: shop.id,
    userId: customerUserId,
    email,
    phone,
  });
  if (!uniqueContact.ok) return { error: uniqueContact.error };

  if (customerUserId) {
    await ensureShopCustomerMembership(shop.id, customerUserId);
    await prisma.shopCustomerMembership.update({
      where: { shopId_userId: { shopId: shop.id, userId: customerUserId } },
      data: { customerEmail: email, customerPhone: phone },
    });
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
  const emailRaw = String(formData.get("email") ?? "").trim() || null;
  const email = emailRaw ? normalizeEmail(emailRaw) : null;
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

  const uniqueContact = await assertUniqueCustomerContactInShop({
    shopId: shop.id,
    email,
    phone,
  });
  if (!uniqueContact.ok) return { error: uniqueContact.error };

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
  const emailRaw = String(formData.get("email") ?? "").trim() || null;
  const email = emailRaw ? normalizeEmail(emailRaw) : null;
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
      customerUserId: true,
      shop: { select: { slug: true, timezone: true } },
    },
  });
  if (!existing) return { error: "We couldn't find that reservation." };

  const uniqueContact = await assertUniqueCustomerContactInShop({
    shopId: existing.shopId,
    userId: existing.customerUserId,
    email,
    phone,
  });
  if (!uniqueContact.ok) return { error: uniqueContact.error };

  if (existing.customerUserId) {
    await ensureShopCustomerMembership(existing.shopId, existing.customerUserId);
    await prisma.shopCustomerMembership.update({
      where: { shopId_userId: { shopId: existing.shopId, userId: existing.customerUserId } },
      data: { customerEmail: email, customerPhone: phone },
    });
  }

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

export type CancelByTokenResult = {
  error?: string;
  ok?: boolean;
  /** deleted | requested | already_requested */
  outcome?: "deleted" | "requested" | "already_requested";
};

async function sendCancelRequestEmail(params: {
  ownerEmail: string;
  shopName: string;
  shopSlug: string;
  timeZone: string;
  clientName: string;
  startAt: Date;
  serviceName: string;
  stylistName: string;
}) {
  const { headers } = await import("next/headers");
  const { defaultTenantHostname } = await import("@/lib/platform-host");
  const { formatTimeInTimeZone } = await import("@/lib/timezone");
  const { logEmailToConsole, sendTransactionalEmail } = await import(
    "@/lib/transactional-email"
  );

  const hdrs = await headers();
  const fallbackHost = defaultTenantHostname(params.shopSlug);
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? fallbackHost;
  const protoHeader = hdrs.get("x-forwarded-proto");
  const proto =
    protoHeader ?? (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
  const origin = `${proto}://${host}`;
  const scheduleUrl = `${origin}/admin/schedule`;
  const at = formatTimeInTimeZone(params.startAt, params.timeZone);
  const day = params.startAt.toLocaleDateString("en-US", { timeZone: params.timeZone });
  const subject = `Cancellation request — ${params.shopName}`;
  const text = `${params.clientName} requested to cancel their appointment on ${day} at ${at}.\n\nService: ${params.serviceName}\nStylist: ${params.stylistName}\n\nReview in Schedule:\n${scheduleUrl}`;
  const html = `<p><strong>${params.clientName}</strong> requested to cancel their appointment on <strong>${day}</strong> at <strong>${at}</strong>.</p><p>Service: <strong>${params.serviceName}</strong><br/>Stylist: <strong>${params.stylistName}</strong></p><p><a href="${scheduleUrl}">Open Schedule</a></p>`;

  try {
    await sendTransactionalEmail({ to: params.ownerEmail, subject, text, html });
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      logEmailToConsole(params.ownerEmail, subject, text);
      return;
    }
    console.error("Cancel request email failed", error);
  }
}

/** Customer-facing cancel / cancel-request via manage link. */
export async function cancelAppointmentByToken(token: string): Promise<CancelByTokenResult> {
  const {
    cancellationCutoffMessage,
    isCancellationPolicy,
    isWithinCancellationCutoff,
  } = await import("@/lib/cancellation-policy");

  const existing = await prisma.appointment.findUnique({
    where: { manageToken: token },
    include: {
      service: { select: { name: true } },
      stylist: { select: { name: true } },
      shop: {
        select: {
          id: true,
          name: true,
          slug: true,
          timezone: true,
          cancellationPolicy: true,
          cancellationMinHoursBefore: true,
          owner: { select: { email: true } },
        },
      },
    },
  });
  if (!existing) return { error: "Appointment not found." };

  const policy = isCancellationPolicy(existing.shop.cancellationPolicy)
    ? existing.shop.cancellationPolicy
    : "allow";

  if (policy === "disallow") {
    return {
      error: "This shop does not allow online cancellations. Please contact them directly.",
    };
  }

  if (existing.cancelRequestedAt) {
    return { ok: true, outcome: "already_requested" };
  }

  if (
    !isWithinCancellationCutoff(existing.startAt, existing.shop.cancellationMinHoursBefore)
  ) {
    return { error: cancellationCutoffMessage(existing.shop.cancellationMinHoursBefore) };
  }

  if (policy === "require_approval") {
    await prisma.appointment.update({
      where: { id: existing.id },
      data: { cancelRequestedAt: new Date() },
    });
    await sendCancelRequestEmail({
      ownerEmail: existing.shop.owner.email,
      shopName: existing.shop.name,
      shopSlug: existing.shop.slug,
      timeZone: existing.shop.timezone,
      clientName: existing.clientName,
      startAt: existing.startAt,
      serviceName: existing.service.name,
      stylistName: existing.stylist.name,
    });
    revalidatePath(`/manage/${token}`);
    revalidatePath("/admin/schedule");
    revalidatePath("/admin");
    return { ok: true, outcome: "requested" };
  }

  await prisma.appointment.delete({ where: { id: existing.id } });
  revalidatePath("/");
  revalidatePath("/admin");
  return { ok: true, outcome: "deleted" };
}

/** @deprecated Prefer cancelAppointmentByToken */
export async function deleteAppointmentByToken(token: string) {
  await cancelAppointmentByToken(token);
}

export async function approveCancelRequest(
  shopSlug: string,
  appointmentId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const shop = await resolveShopFromSlug(shopSlug);
  if (!shop) return { ok: false, error: "Shop not found." };
  try {
    await requireOwnerSession(shop.id);
  } catch {
    return { ok: false, error: "Sign in required." };
  }

  const existing = await prisma.appointment.findFirst({
    where: { id: appointmentId, shopId: shop.id },
    select: { id: true, cancelRequestedAt: true },
  });
  if (!existing) return { ok: false, error: "Appointment not found." };
  if (!existing.cancelRequestedAt) {
    return { ok: false, error: "No cancellation request pending." };
  }

  await prisma.appointment.delete({ where: { id: existing.id } });
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/schedule");
  return { ok: true };
}

export async function denyCancelRequest(
  shopSlug: string,
  appointmentId: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const shop = await resolveShopFromSlug(shopSlug);
  if (!shop) return { ok: false, error: "Shop not found." };
  try {
    await requireOwnerSession(shop.id);
  } catch {
    return { ok: false, error: "Sign in required." };
  }

  const existing = await prisma.appointment.findFirst({
    where: { id: appointmentId, shopId: shop.id },
    select: { id: true, cancelRequestedAt: true },
  });
  if (!existing) return { ok: false, error: "Appointment not found." };
  if (!existing.cancelRequestedAt) {
    return { ok: false, error: "No cancellation request pending." };
  }

  await prisma.appointment.update({
    where: { id: existing.id },
    data: { cancelRequestedAt: null },
  });
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/schedule");
  return { ok: true };
}
