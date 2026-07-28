import { AdminStorefrontPage } from "@/components/admin-storefront-page";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function StorefrontPage() {
  const { ctx } = await requireTenantAdminPage();

  const shop = await prisma.shop.findUniqueOrThrow({
    where: { id: ctx.shop.id },
    select: {
      tagline: true,
      heroHeadline: true,
      heroSubtext: true,
      accentColor: true,
      aboutText: true,
      contactEmail: true,
      contactPhone: true,
      addressLine: true,
      calendarBlockHeadline: true,
      calendarBlockBody: true,
      calendarPageHeadline: true,
      calendarPageBody: true,
    },
  });

  return <AdminStorefrontPage settings={shop} />;
}
