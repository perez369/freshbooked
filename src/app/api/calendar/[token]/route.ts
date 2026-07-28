import { NextResponse } from "next/server";
import { buildIcsCalendar, type IcsEvent } from "@/lib/ics";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ token: string }> };

function filenameFromName(name: string) {
  return name.replace(/[^a-z0-9]+/gi, "-").toLowerCase() || "calendar";
}

export async function GET(_request: Request, { params }: Props) {
  const { token } = await params;
  if (!token || token.length < 16) {
    return new NextResponse("Not found", { status: 404 });
  }

  // Personal member feed — appointments + events this member can access
  const membership = await prisma.shopCustomerMembership.findUnique({
    where: { calendarFeedToken: token },
    include: { shop: { select: { id: true, name: true } } },
  });

  if (membership) {
    const [appointments, activeSubscriptions] = await Promise.all([
      prisma.appointment.findMany({
        where: {
          shopId: membership.shopId,
          customerUserId: membership.userId,
        },
        orderBy: { startAt: "asc" },
        include: {
          service: { select: { name: true, durationMinutes: true } },
          stylist: { select: { name: true } },
        },
      }),
      prisma.contentSubscription.findMany({
        where: {
          shopId: membership.shopId,
          userId: membership.userId,
          status: { in: ["active", "past_due"] },
        },
        select: { planId: true },
      }),
    ]);

    const planIds = activeSubscriptions.map((s) => s.planId);
    const calendarEvents = await prisma.calendarEvent.findMany({
      where: {
        shopId: membership.shopId,
        OR: [
          { requiredPlanId: null },
          ...(planIds.length > 0 ? [{ requiredPlanId: { in: planIds } }] : []),
        ],
      },
      orderBy: { startAt: "asc" },
    });

    const events: IcsEvent[] = [
      ...appointments.map((apt) => {
        const endAt = new Date(
          apt.startAt.getTime() + apt.service.durationMinutes * 60_000,
        );
        return {
          uid: `appointment-${apt.id}@freshbooked`,
          title: `${apt.service.name} with ${apt.stylist.name}`,
          description: apt.notes,
          startAt: apt.startAt,
          endAt,
          stamp: apt.updatedAt,
        };
      }),
      ...calendarEvents.map((event) => ({
        uid: `event-${event.id}@freshbooked`,
        title: event.title,
        description: event.description,
        location: event.location,
        startAt: event.startAt,
        endAt: event.endAt,
        stamp: event.updatedAt,
      })),
    ];

    const ics = buildIcsCalendar({
      calendarName: membership.shop.name,
      events,
    });

    return new NextResponse(ics, {
      status: 200,
      headers: {
        "Content-Type": "text/calendar; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filenameFromName(membership.shop.name)}-calendar.ics"`,
        "Cache-Control": "no-cache, no-store, must-revalidate",
      },
    });
  }

  // Legacy plan-token feed (published CalendarEvents) — keep working for existing subscribers
  const subscription = await prisma.contentSubscription.findUnique({
    where: { calendarFeedToken: token },
    include: {
      shop: { select: { id: true, name: true } },
      plan: { select: { id: true, name: true } },
    },
  });

  if (!subscription || subscription.status !== "active") {
    return new NextResponse("Not found", { status: 404 });
  }

  const events = await prisma.calendarEvent.findMany({
    where: {
      shopId: subscription.shopId,
      OR: [{ requiredPlanId: null }, { requiredPlanId: subscription.planId }],
    },
    orderBy: { startAt: "asc" },
  });

  const ics = buildIcsCalendar({
    calendarName: `${subscription.shop.name} — ${subscription.plan.name}`,
    events: events.map((event) => ({
      uid: `event-${event.id}@freshbooked`,
      title: event.title,
      description: event.description,
      location: event.location,
      startAt: event.startAt,
      endAt: event.endAt,
      stamp: event.updatedAt,
    })),
  });

  return new NextResponse(ics, {
    status: 200,
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filenameFromName(subscription.shop.name)}-events.ics"`,
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
