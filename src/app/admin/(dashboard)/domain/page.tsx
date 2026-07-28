import { AdminDomainPage } from "@/components/admin-domain-page";
import { listShopDomainStatuses } from "@/app/actions/domains";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { defaultTenantHostname } from "@/lib/platform-host";
import { isVercelDomainsConfigured } from "@/lib/vercel-domains";

export default async function DomainPage() {
  const { ctx } = await requireTenantAdminPage();
  const domains = await listShopDomainStatuses();

  return (
    <AdminDomainPage
      defaultHostname={defaultTenantHostname(ctx.shop.slug)}
      domains={domains}
      vercelConfigured={isVercelDomainsConfigured()}
    />
  );
}
