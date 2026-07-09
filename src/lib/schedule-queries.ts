import { prisma } from "@/lib/prisma";
import { boundsForYmd } from "@/lib/date-bounds";
import { normalizeHostname } from "@/lib/platform-host";

export async function getShopBySlug(slug: string) {
  return prisma.shop.findUnique({
    where: { slug },
    include: {
      owner: { select: { id: true, email: true, name: true } },
    },
  });
}

export async function getStylistsForShop(shopId: string) {
  return prisma.stylist.findMany({
    where: { shopId, active: true },
    orderBy: { name: "asc" },
  });
}

export async function getServicesForShop(shopId: string) {
  return prisma.service.findMany({
    where: { shopId },
    orderBy: { name: "asc" },
  });
}

export async function getAppointmentsForShopDay(shopId: string, ymd: string) {
  const { start, end } = boundsForYmd(ymd);
  return prisma.appointment.findMany({
    where: {
      shopId,
      startAt: { gte: start, lte: end },
    },
    include: { stylist: true, service: true },
    orderBy: { startAt: "asc" },
  });
}

export async function getShopByHostname(host: string) {
  const hostname = normalizeHostname(host);
  const record = await prisma.shopDomain.findUnique({
    where: { hostname },
    include: { shop: true },
  });
  return record?.shop ?? null;
}

export async function listAccountsWithDomains() {
  return prisma.shop.findMany({
    orderBy: { name: "asc" },
    include: {
      owner: { select: { id: true, email: true, name: true } },
      domains: { orderBy: { hostname: "asc" } },
      _count: { select: { appointments: true, stylists: true, services: true } },
    },
  });
}

export async function getAccountById(id: string) {
  return prisma.shop.findUnique({
    where: { id },
    include: {
      owner: { select: { id: true, email: true, name: true } },
      domains: { orderBy: { hostname: "asc" } },
      _count: { select: { appointments: true, stylists: true, services: true } },
    },
  });
}

export async function getAppointmentByManageToken(token: string) {
  return prisma.appointment.findUnique({
    where: { manageToken: token },
    include: {
      shop: { select: { id: true, name: true, slug: true } },
      stylist: true,
      service: true,
    },
  });
}
