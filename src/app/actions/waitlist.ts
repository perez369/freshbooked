"use server";

import { randomBytes } from "node:crypto";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { formatTimeInTimeZone } from "@/lib/timezone";
import { defaultTenantHostname } from "@/lib/platform-host";
import { logEmailToConsole, sendTransactionalEmail } from "@/lib/transactional-email";
import { appointmentsOverlap } from "@/lib/availability";

function requestOriginFromHeaders(fallbackHost: string) {
  return headers().then((h) => {
    const host = h.get("x-forwarded-host") ?? h.get("host") ?? fallbackHost;
    const protoHeader = h.get("x-forwarded-proto");
    const proto = protoHeader ?? (host.includes("localhost") || host.startsWith("127.") ? "http" : "https");
    return `${proto}://${host}`;
  });
}

async function sendEmailSafe(params: { to: string; subject: string; text: string; html: string }) {
  try {
    await sendTransactionalEmail(params);
  } catch (error) {
    if (process.env.NODE_ENV === "development") {
      logEmailToConsole(params.to, params.subject, params.text);
      return;
    }
    console.error("Waitlist email send failed", error);
  }
}

export async function createWaitlistRequest(params: {
  shopId: string;
  shopSlug: string;
  shopName: string;
  shopTimeZone: string;
  sourceAppointmentId: string;
  requesterName: string;
  requesterEmail: string | null;
  requesterPhone: string | null;
  requesterNotes: string | null;
  serviceId: string;
  stylistId: string;
  startAt: Date;
}) {
  const token = randomBytes(16).toString("hex");
  const created = await prisma.appointmentWaitlistRequest.create({
    data: {
      shopId: params.shopId,
      sourceAppointmentId: params.sourceAppointmentId,
      serviceId: params.serviceId,
      stylistId: params.stylistId,
      requestToken: token,
      requesterName: params.requesterName,
      requesterEmail: params.requesterEmail,
      requesterPhone: params.requesterPhone,
      requesterNotes: params.requesterNotes,
      startAt: params.startAt,
    },
    include: {
      sourceAppointment: {
        include: {
          service: { select: { name: true } },
          stylist: { select: { name: true } },
        },
      },
      service: { select: { name: true } },
      stylist: { select: { name: true } },
    },
  });

  const sourceOwnerEmail = created.sourceAppointment?.email;
  if (sourceOwnerEmail) {
    const origin = await requestOriginFromHeaders(defaultTenantHostname(params.shopSlug));
    const reviewUrl = `${origin}/manage/waitlist/${token}`;
    const at = formatTimeInTimeZone(params.startAt, params.shopTimeZone);
    const day = params.startAt.toLocaleDateString("en-US", { timeZone: params.shopTimeZone });
    const subject = `Waitlist request for ${params.shopName}`;
    const text = `${created.requesterName} requested your flexible slot on ${day} at ${at}.\n\nRequested service: ${created.service.name}\nRequested stylist: ${created.stylist.name}\n\nReview request:\n${reviewUrl}`;
    const html = `<p><strong>${created.requesterName}</strong> requested your flexible slot on <strong>${day}</strong> at <strong>${at}</strong>.</p><p>Requested service: <strong>${created.service.name}</strong><br/>Requested stylist: <strong>${created.stylist.name}</strong></p><p><a href="${reviewUrl}">Review request</a></p>`;
    await sendEmailSafe({
      to: sourceOwnerEmail,
      subject,
      text,
      html,
    });
  }

  return created;
}

export async function approveWaitlistRequest(token: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const req = await prisma.appointmentWaitlistRequest.findUnique({
    where: { requestToken: token },
    include: {
      shop: true,
      sourceAppointment: { include: { service: true, stylist: true } },
      service: true,
      stylist: true,
    },
  });
  if (!req) return { ok: false, error: "Request not found." };
  if (req.status !== "pending") return { ok: false, error: "This request is already resolved." };
  if (!req.sourceAppointment || !req.sourceAppointment.isFlexible) {
    return { ok: false, error: "The source slot is no longer flexible." };
  }
  const sourceAppointment = req.sourceAppointment;
  const sourceAppointmentId = req.sourceAppointmentId;

  const requesterManageToken = randomBytes(16).toString("hex");
  try {
    await prisma.$transaction(async (tx) => {
      const dayAppointments = await tx.appointment.findMany({
        where: {
          shopId: req.shopId,
          stylistId: req.stylistId,
          ...(sourceAppointmentId ? { id: { not: sourceAppointmentId } } : {}),
          isFlexible: false,
        },
        include: { service: { select: { durationMinutes: true } } },
      });
      const hasConflict = dayAppointments.some((apt) =>
        appointmentsOverlap(
          req.startAt,
          req.service.durationMinutes,
          apt.startAt,
          apt.service.durationMinutes,
        ),
      );
      if (hasConflict) {
        throw new Error("SLOT_CONFLICT");
      }

      const appointment = await tx.appointment.create({
        data: {
          shopId: req.shopId,
          manageToken: requesterManageToken,
          clientName: req.requesterName,
          email: req.requesterEmail,
          phone: req.requesterPhone,
          notes: req.requesterNotes,
          startAt: sourceAppointment.startAt,
          stylistId: req.stylistId,
          serviceId: req.serviceId,
          isFlexible: false,
        },
      });

      await tx.appointmentWaitlistRequest.update({
        where: { id: req.id },
        data: {
          status: "approved",
          resolvedAt: new Date(),
          resolvedAppointmentId: appointment.id,
        },
      });

      await tx.appointmentWaitlistRequest.updateMany({
        where: { sourceAppointmentId, status: "pending", id: { not: req.id } },
        data: { status: "rejected", resolvedAt: new Date() },
      });

      if (sourceAppointmentId) {
        await tx.appointment.delete({ where: { id: sourceAppointmentId } });
      }
    });
  } catch (error) {
    if (error instanceof Error && error.message === "SLOT_CONFLICT") {
      return { ok: false, error: "That slot is no longer available." };
    }
    return { ok: false, error: "Could not approve this request." };
  }

  if (req.requesterEmail) {
    const origin = await requestOriginFromHeaders(defaultTenantHostname(req.shop.slug));
    const manageUrl = `${origin}/manage/${requesterManageToken}`;
    const at = formatTimeInTimeZone(req.startAt, req.shop.timezone);
    const day = req.startAt.toLocaleDateString("en-US", { timeZone: req.shop.timezone });
    const subject = `Appointment confirmed at ${req.shop.name}`;
    const text = `Your waitlist request was approved.\n\nAppointment: ${day} at ${at}\nService: ${req.service.name}\nStylist: ${req.stylist.name}\n\nManage booking:\n${manageUrl}`;
    const html = `<p>Your waitlist request was approved.</p><p>Appointment: <strong>${day}</strong> at <strong>${at}</strong><br/>Service: <strong>${req.service.name}</strong><br/>Stylist: <strong>${req.stylist.name}</strong></p><p><a href="${manageUrl}">Manage booking</a></p>`;
    await sendEmailSafe({ to: req.requesterEmail, subject, text, html });
  }

  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/manage/waitlist/${token}`);
  return { ok: true };
}

export async function rejectWaitlistRequest(token: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const req = await prisma.appointmentWaitlistRequest.findUnique({
    where: { requestToken: token },
    select: { id: true, status: true },
  });
  if (!req) return { ok: false, error: "Request not found." };
  if (req.status !== "pending") return { ok: false, error: "This request is already resolved." };

  try {
    await prisma.appointmentWaitlistRequest.update({
      where: { id: req.id },
      data: { status: "rejected", resolvedAt: new Date() },
    });
    revalidatePath(`/manage/waitlist/${token}`);
    return { ok: true };
  } catch {
    return { ok: false, error: "Could not reject this request." };
  }
}
