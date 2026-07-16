import { ShopAdminShell } from "@/components/shop-admin-shell";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { getRequestPathname } from "@/lib/request-path";

export default async function AdminDashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { ctx, session } = await requireTenantAdminPage();
  const pathname = await getRequestPathname();
  const fillViewport = pathname === "/admin/storefront/layout";

  return (
    <ShopAdminShell
      shopName={ctx.shop.name}
      merchantType={ctx.shop.merchantType}
      ownerSession={session}
      fillViewport={fillViewport}
    >
      {children}
    </ShopAdminShell>
  );
}
