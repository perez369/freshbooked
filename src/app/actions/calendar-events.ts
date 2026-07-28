"use server";

import { revalidatePath } from "next/cache";
import { requireOwnerSession } from "@/lib/owner-auth";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";
import { dateFromYmdTime } from "@/lib/availability";

export type CalendarEventFormState = {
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

function revalidateEventPaths() {
  revalidatePath("/admin/events");
  revalidatePath("/admin");
}

function parseEventTimes(
  formData: FormData,
  timeZone: string,
): { startAt: Date; endAt: Date } | { error: string } {
  const date = String(formData.get("date") ?? "").trim();
  const startTime = String(formData.get("startTime") ?? "").trim();
  const endTime = String(formData.get("endTime") ?? "").trim();

  const startAt = dateFromYmdTime(date, startTime, timeZone);
  const endAt = dateFromYmdTime(date, endTime, timeZone);
  if (!startAt || !endAt) return { error: "Enter a valid date and times." };
  if (endAt.getTime() <= startAt.getTime()) {
    return { error: "End time must be after start time." };
  }
  return { startAt, endAt };
}

async function parseRequiredPlanId(shopId: string, raw: string): Promise<string | null | { error: string }> {
  const value = raw.trim();
  if (!value) return null;
  const plan = await prisma.contentPlan.findFirst({
    where: { id: value, shopId },
    select: { id: true },
  });
  if (!plan) return { error: "Invalid plan selected." };
  return plan.id;
}

export async function addCalendarEvent(
  _prev: CalendarEventFormState,
  formData: FormData,
): Promise<CalendarEventFormState> {
  const shopId = await getAuthedContentCreatorShopId();
  if (!shopId) return { error: "Sign in required." };

  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: { timezone: true },
  });
  if (!shop) return { error: "Shop not found." };

  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const location = String(formData.get("location") ?? "").trim() || null;
  if (!title) return { error: "Event title is required." };

  const times = parseEventTimes(formData, shop.timezone);
  if ("error" in times) return times;

  const requiredPlanResult = await parseRequiredPlanId(
    shopId,
    String(formData.get("requiredPlanId") ?? ""),
  );
  if (typeof requiredPlanResult === "object" && requiredPlanResult !== null && "error" in requiredPlanResult) {
    return requiredPlanResult;
  }

  try {
    await prisma.calendarEvent.create({
      data: {
        shopId,
        title,
        description,
        location,
        startAt: times.startAt,
        endAt: times.endAt,
        requiredPlanId: requiredPlanResult,
      },
    });
    revalidateEventPaths();
    return { ok: true };
  } catch {
    return { error: "Could not create event." };
  }
}

export async function updateCalendarEvent(
  _prev: CalendarEventFormState,
  formData: FormData,
): Promise<CalendarEventFormState> {
  const shopId = await getAuthedContentCreatorShopId();
  if (!shopId) return { error: "Sign in required." };

  const shop = await prisma.shop.findUnique({
    where: { id: shopId },
    select: { timezone: true },
  });
  if (!shop) return { error: "Shop not found." };

  const id = String(formData.get("id") ?? "");
  const title = String(formData.get("title") ?? "").trim();
  const description = String(formData.get("description") ?? "").trim() || null;
  const location = String(formData.get("location") ?? "").trim() || null;
  if (!id || !title) return { error: "Event title is required." };

  const event = await prisma.calendarEvent.findFirst({ where: { id, shopId } });
  if (!event) return { error: "Event not found." };

  const times = parseEventTimes(formData, shop.timezone);
  if ("error" in times) return times;

  const requiredPlanResult = await parseRequiredPlanId(
    shopId,
    String(formData.get("requiredPlanId") ?? ""),
  );
  if (typeof requiredPlanResult === "object" && requiredPlanResult !== null && "error" in requiredPlanResult) {
    return requiredPlanResult;
  }

  try {
    await prisma.calendarEvent.update({
      where: { id },
      data: {
        title,
        description,
        location,
        startAt: times.startAt,
        endAt: times.endAt,
        requiredPlanId: requiredPlanResult,
      },
    });
    revalidateEventPaths();
    return { ok: true };
  } catch {
    return { error: "Could not update event." };
  }
}

export async function deleteCalendarEvent(
  _prev: CalendarEventFormState,
  formData: FormData,
): Promise<CalendarEventFormState> {
  const shopId = await getAuthedContentCreatorShopId();
  if (!shopId) return { error: "Sign in required." };

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "Missing event." };

  const event = await prisma.calendarEvent.findFirst({ where: { id, shopId } });
  if (!event) return { error: "Event not found." };

  try {
    await prisma.calendarEvent.delete({ where: { id } });
    revalidateEventPaths();
    return { ok: true };
  } catch {
    return { error: "Could not delete event." };
  }
}
