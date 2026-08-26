import { AdminEventsPage } from "@/components/admin-events-page";
import { requireShopFeaturePage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function EventsAdminPage() {
  const { ctx } = await requireShopFeaturePage("events");

  const [events, plans] = await Promise.all([
    prisma.calendarEvent.findMany({
      where: { shopId: ctx.shop.id },
      orderBy: { startAt: "asc" },
      include: { requiredPlan: { select: { name: true } } },
    }),
    prisma.contentPlan.findMany({
      where: { shopId: ctx.shop.id },
      orderBy: { sortOrder: "asc" },
      select: { id: true, name: true },
    }),
  ]);

  return (
    <AdminEventsPage
      events={events.map((e) => ({
        id: e.id,
        title: e.title,
        description: e.description,
        location: e.location,
        startAt: e.startAt.toISOString(),
        endAt: e.endAt.toISOString(),
        requiredPlanId: e.requiredPlanId,
        requiredPlan: e.requiredPlan,
      }))}
      plans={plans}
    />
  );
}
