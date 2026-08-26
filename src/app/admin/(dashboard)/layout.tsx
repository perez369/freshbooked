import { ShopAdminShell } from "@/components/shop-admin-shell";
import { requireTenantAdminPage } from "@/lib/owner-page";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { ctx, session } = await requireTenantAdminPage();

  return (
    <ShopAdminShell
      shopName={ctx.shop.name}
      merchantType={ctx.shop.merchantType}
      features={ctx.shop.features}
      ownerSession={session}
    >
      {children}
    </ShopAdminShell>
  );
}
