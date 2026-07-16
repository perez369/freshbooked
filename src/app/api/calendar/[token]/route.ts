import { NextResponse } from "next/server";
import { buildIcsCalendar } from "@/lib/ics";
import { prisma } from "@/lib/prisma";

type Props = { params: Promise<{ token: string }> };

export async function GET(_request: Request, { params }: Props) {
  const { token } = await params;
  if (!token || token.length < 16) {
    return new NextResponse("Not found", { status: 404 });
  }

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
      uid: `${event.id}@freshbooked`,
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
      "Content-Disposition": `attachment; filename="${subscription.shop.name.replace(/[^a-z0-9]+/gi, "-").toLowerCase()}-events.ics"`,
      "Cache-Control": "no-cache, no-store, must-revalidate",
    },
  });
}
