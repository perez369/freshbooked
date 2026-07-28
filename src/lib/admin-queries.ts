import { prisma } from "@/lib/prisma";
import { addDaysYmd, boundsForYmd, startOfWeekYmd } from "@/lib/date-bounds";
import { getDefaultShopTimeZone } from "@/lib/timezone";

export async function getShopDashboardStats(
  shopId: string,
  todayYmdValue: string,
  timeZone: string = getDefaultShopTimeZone(),
) {
  const { start: todayStart, end: todayEnd } = boundsForYmd(todayYmdValue, timeZone);

  const weekStartYmd = startOfWeekYmd(todayYmdValue, timeZone);
  const weekEndYmd = addDaysYmd(weekStartYmd, 6);
  const { start: weekStart } = boundsForYmd(weekStartYmd, timeZone);
  const { end: weekEnd } = boundsForYmd(weekEndYmd, timeZone);

  const [y, m] = todayYmdValue.split("-").map(Number);
  const monthStartYmd = `${y}-${String(m).padStart(2, "0")}-01`;
  const nextMonth = m === 12 ? { y: y + 1, m: 1 } : { y, m: m + 1 };
  const firstNext = `${nextMonth.y}-${String(nextMonth.m).padStart(2, "0")}-01`;
  const lastOfMonth = addDaysYmd(firstNext, -1);
  const { start: monthStart } = boundsForYmd(monthStartYmd, timeZone);
  const { end: monthEnd } = boundsForYmd(lastOfMonth, timeZone);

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
