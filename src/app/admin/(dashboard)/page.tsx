import { AdminDashboard } from "@/components/admin-dashboard";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { getShopDashboardStats } from "@/lib/admin-queries";
import { todayYmd } from "@/lib/date-bounds";

export default async function AdminPage() {
  const { ctx } = await requireTenantAdminPage();

  const stats = await getShopDashboardStats(ctx.shop.id, todayYmd());

  return <AdminDashboard stats={stats} shopName={ctx.shop.name} merchantType={ctx.shop.merchantType} />;
}
