import { prisma } from "@/lib/prisma";
import { boundsForYmd } from "@/lib/date-bounds";

export async function getShopDashboardStats(shopId: string, todayYmd: string) {
  const { start: todayStart, end: todayEnd } = boundsForYmd(todayYmd);

  const weekStart = new Date(todayStart);
  weekStart.setDate(weekStart.getDate() - weekStart.getDay());
  weekStart.setHours(0, 0, 0, 0);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekEnd.getDate() + 6);
  weekEnd.setHours(23, 59, 59, 999);

  const monthStart = new Date(todayStart.getFullYear(), todayStart.getMonth(), 1);
  const monthEnd = new Date(todayStart.getFullYear(), todayStart.getMonth() + 1, 0, 23, 59, 59, 999);

  const [
    todayCount,
    weekCount,
    monthCount,
    totalCount,
    activeStaff,
    serviceCount,
    todayRevenue,
    weekRevenue,
    monthRevenue,
    recentAppointments,
  ] = await Promise.all([
    prisma.appointment.count({
      where: { shopId, startAt: { gte: todayStart, lte: todayEnd } },
    }),
    prisma.appointment.count({
      where: { shopId, startAt: { gte: weekStart, lte: weekEnd } },
    }),
    prisma.appointment.count({
      where: { shopId, startAt: { gte: monthStart, lte: monthEnd } },
    }),
    prisma.appointment.count({ where: { shopId } }),
    prisma.stylist.count({ where: { shopId, active: true } }),
    prisma.service.count({ where: { shopId } }),
    prisma.appointment.findMany({
      where: { shopId, startAt: { gte: todayStart, lte: todayEnd } },
      include: { service: { select: { priceCents: true } } },
    }),
    prisma.appointment.findMany({
      where: { shopId, startAt: { gte: weekStart, lte: weekEnd } },
      include: { service: { select: { priceCents: true } } },
    }),
    prisma.appointment.findMany({
      where: { shopId, startAt: { gte: monthStart, lte: monthEnd } },
      include: { service: { select: { priceCents: true } } },
    }),
    prisma.appointment.findMany({
      where: { shopId },
      orderBy: { createdAt: "desc" },
      take: 5,
      include: {
        stylist: { select: { name: true } },
        service: { select: { name: true, priceCents: true } },
      },
    }),
  ]);

  const sumCents = (rows: { service: { priceCents: number } }[]) =>
    rows.reduce((s, r) => s + r.service.priceCents, 0);

  return {
    todayCount,
    weekCount,
    monthCount,
    totalCount,
    activeStaff,
    serviceCount,
    todayRevenueCents: sumCents(todayRevenue),
    weekRevenueCents: sumCents(weekRevenue),
    monthRevenueCents: sumCents(monthRevenue),
    recentAppointments: recentAppointments.map((a) => ({
      id: a.id,
      clientName: a.clientName,
      startAt: a.startAt.toISOString(),
      stylistName: a.stylist.name,
      serviceName: a.service.name,
      priceCents: a.service.priceCents,
      createdAt: a.createdAt.toISOString(),
    })),
  };
}

export type DashboardStats = Awaited<ReturnType<typeof getShopDashboardStats>>;
