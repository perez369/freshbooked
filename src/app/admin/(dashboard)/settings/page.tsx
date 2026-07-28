import { AdminGeneralSettingsPage } from "@/components/admin-general-settings-page";
import { requireTenantAdminPage } from "@/lib/owner-page";

export default async function GeneralSettingsPage() {
  const { ctx } = await requireTenantAdminPage();
  return <AdminGeneralSettingsPage timezone={ctx.shop.timezone} />;
}
