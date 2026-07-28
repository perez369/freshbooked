import { prisma } from "@/lib/prisma";
import { boundsForYmd } from "@/lib/date-bounds";
import {
  accountIdFromTenantHostname,
  getTenantBaseDomain,
  isLocalTenantHostname,
  normalizeHostname,
} from "@/lib/platform-host";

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

export async function getAppointmentsForShopDay(
  shopId: string,
  ymd: string,
  timeZone?: string,
) {
  const { start, end } = boundsForYmd(ymd, timeZone);
  return prisma.appointment.findMany({
    where: {
      shopId,
      startAt: { gte: start, lte: end },
    },
    include: { stylist: true, service: true },
    orderBy: { startAt: "asc" },
  });
}

/** Inclusive YMD range (shop timezone day bounds). */
export async function getAppointmentsForShopRange(
  shopId: string,
  startYmd: string,
  endYmd: string,
  timeZone?: string,
) {
  const { start } = boundsForYmd(startYmd, timeZone);
  const { end } = boundsForYmd(endYmd, timeZone);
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
  if (record?.shop) return record.shop;

  // Fallback: `{slug}.store.freshbooked.com` or `{slug}.localhost` → shop.slug
  const accountId = accountIdFromTenantHostname(hostname);
  if (!accountId) return null;

  const bySlug = await prisma.shop.findUnique({ where: { slug: accountId } });
  if (bySlug) return bySlug;

  // Local alias when the production host label no longer matches shop.slug
  // e.g. mikes.localhost → mikes.store.freshbooked.com → Mike's Barber Shop
  if (isLocalTenantHostname(hostname)) {
    const managedHost = `${accountId}.${getTenantBaseDomain()}`;
    const managed = await prisma.shopDomain.findUnique({
      where: { hostname: managedHost },
      include: { shop: true },
    });
    if (managed?.shop) return managed.shop;
  }

  return null;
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
