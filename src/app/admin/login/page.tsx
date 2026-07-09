import { OwnerLoginForm } from "@/components/owner-login-form";
import { ShopAdminLoginShell } from "@/components/shop-admin-shell";
import { requireTenantAdminLoginPage } from "@/lib/owner-page";

export default async function AdminLoginPage() {
  const ctx = await requireTenantAdminLoginPage();

  return (
    <ShopAdminLoginShell shopName={ctx.shop.name}>
      <OwnerLoginForm shopName={ctx.shop.name} />
    </ShopAdminLoginShell>
  );
}
