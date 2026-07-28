import { AdminDashboard } from "@/components/admin-dashboard";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { getShopDashboardStats } from "@/lib/admin-queries";
import { getContentCreatorDashboardStats } from "@/lib/content-creator-queries";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { todayYmd } from "@/lib/date-bounds";

export default async function AdminPage() {
  const { ctx } = await requireTenantAdminPage();

  const [stats, contentStats] = await Promise.all([
    getShopDashboardStats(ctx.shop.id, todayYmd(ctx.shop.timezone), ctx.shop.timezone),
    isContentCreatorMerchant(ctx.shop.merchantType)
      ? getContentCreatorDashboardStats(ctx.shop.id)
      : Promise.resolve(undefined),
  ]);

  return (
    <AdminDashboard
      stats={stats}
      contentStats={contentStats}
      shopName={ctx.shop.name}
      merchantType={ctx.shop.merchantType}
      timeZone={ctx.shop.timezone}
    />
  );
}
