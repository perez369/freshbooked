import { AdminPaymentsPage } from "@/components/admin-payments-page";
import { getShopSquareConnectionStatus } from "@/app/actions/square";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { squareEnvironment } from "@/lib/square";

type Props = {
  searchParams: Promise<{ connected?: string; error?: string }>;
};

export default async function PaymentsSettingsPage({ searchParams }: Props) {
  const { ctx } = await requireTenantAdminPage();
  const params = await searchParams;
  const status = await getShopSquareConnectionStatus(ctx.shop.id);

  return (
    <AdminPaymentsPage
      connected={status?.connected ?? false}
      merchantId={status?.merchantId ?? null}
      locationId={status?.locationId ?? null}
      connectedAt={status?.connectedAt ?? null}
      platformFeeBps={status?.platformFeeBps ?? 0}
      squareConfigured={status?.squareConfigured ?? false}
      sandbox={squareEnvironment() === "sandbox"}
      flash={params.connected === "1" ? "connected" : params.error ? "error" : undefined}
      errorCode={params.error ?? null}
    />
  );
}
