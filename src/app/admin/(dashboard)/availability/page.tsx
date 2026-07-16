import { AdminAvailabilityPage } from "@/components/admin-availability-page";
import { getAvailabilityForAdmin } from "@/app/actions/availability";
import { requireSchedulingMerchantPage } from "@/lib/owner-page";

export default async function AvailabilityAdminPage() {
  const { ctx } = await requireSchedulingMerchantPage();
  const hours = await getAvailabilityForAdmin(ctx.shop.id);
  return <AdminAvailabilityPage hours={hours} />;
}
