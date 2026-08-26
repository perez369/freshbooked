import { AdminDashboard } from "@/components/admin-dashboard";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { getShopDashboardStats } from "@/lib/admin-queries";
import { getContentCreatorDashboardStats } from "@/lib/content-creator-queries";
import { todayYmd } from "@/lib/date-bounds";

export default async function AdminPage() {
  const { ctx } = await requireTenantAdminPage();
  const { features } = ctx.shop;

  const [stats, contentStats] = await Promise.all([
    features.scheduling
      ? getShopDashboardStats(ctx.shop.id, todayYmd(ctx.shop.timezone), ctx.shop.timezone)
      : Promise.resolve(null),
    features.memberships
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
      features={features}
    />
  );
}
