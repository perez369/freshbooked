import { prisma } from "@/lib/prisma";
import { DEFAULT_SHOP_HOURS, type ShopHoursDay } from "@/lib/availability";
import { boundsForYmd } from "@/lib/date-bounds";

export async function ensureDefaultShopAvailability(shopId: string) {
  const count = await prisma.shopAvailability.count({ where: { shopId } });
  if (count > 0) return;

  await prisma.shopAvailability.createMany({
    data: DEFAULT_SHOP_HOURS.map((day) => ({
      shopId,
      dayOfWeek: day.dayOfWeek,
      enabled: day.enabled,
      startMinutes: day.startMinutes,
      endMinutes: day.endMinutes,
    })),
  });
}

export async function getShopAvailability(shopId: string): Promise<ShopHoursDay[]> {
  await ensureDefaultShopAvailability(shopId);
  const rows = await prisma.shopAvailability.findMany({
    where: { shopId },
    orderBy: { dayOfWeek: "asc" },
  });
  return rows.map((row) => ({
    dayOfWeek: row.dayOfWeek,
    enabled: row.enabled,
    startMinutes: row.startMinutes,
    endMinutes: row.endMinutes,
  }));
}

export async function getStylistAppointmentsForDay(
  shopId: string,
  stylistId: string,
  dateYmd: string,
  excludeAppointmentId?: string,
  timeZone?: string,
) {
  const { start, end } = boundsForYmd(dateYmd, timeZone);

  return prisma.appointment.findMany({
    where: {
      shopId,
      stylistId,
      startAt: { gte: start, lte: end },
      ...(excludeAppointmentId ? { id: { not: excludeAppointmentId } } : {}),
    },
    select: {
      id: true,
      startAt: true,
      isFlexible: true,
      email: true,
      service: { select: { durationMinutes: true } },
    },
    orderBy: { startAt: "asc" },
  });
}
