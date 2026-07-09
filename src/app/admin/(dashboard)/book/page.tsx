import { AdminBookPage } from "@/components/admin-book-page";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { getStylistsForShop, getServicesForShop } from "@/lib/schedule-queries";
import { todayYmd } from "@/lib/date-bounds";

export default async function BookPage() {
  const { ctx } = await requireTenantAdminPage();

  const [stylists, services] = await Promise.all([
    getStylistsForShop(ctx.shop.id),
    getServicesForShop(ctx.shop.id),
  ]);

  return (
    <AdminBookPage
      shopSlug={ctx.shop.slug}
      stylists={stylists}
      services={services}
      defaultDateYmd={todayYmd()}
    />
  );
}
