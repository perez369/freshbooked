import { AdminServicesPage } from "@/components/admin-services-page";
import { requireSchedulingMerchantPage } from "@/lib/owner-page";
import { isPexelsConfigured } from "@/lib/pexels";
import { parseServicesLayout } from "@/lib/services-layout";
import { prisma } from "@/lib/prisma";

export default async function ServicesAdminPage() {
  const { ctx } = await requireSchedulingMerchantPage();

  const [services, shop] = await Promise.all([
    prisma.service.findMany({
      where: { shopId: ctx.shop.id },
      orderBy: { name: "asc" },
      include: { _count: { select: { appointments: true } } },
    }),
    prisma.shop.findUnique({
      where: { id: ctx.shop.id },
      select: { servicesLayout: true },
    }),
  ]);

  return (
    <AdminServicesPage
      services={services}
      servicesLayout={parseServicesLayout(shop?.servicesLayout)}
      pexelsEnabled={isPexelsConfigured()}
    />
  );
}
