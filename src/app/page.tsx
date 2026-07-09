import { PlatformAccounts } from "@/components/platform-accounts";
import { TenantBookView } from "@/components/tenant-book-view";
import { requirePlatformAdminPage } from "@/lib/platform-page";
import { listAccountsWithDomains } from "@/lib/schedule-queries";
import { resolveRequestContext } from "@/lib/request-context";
import { panelMuted } from "@/lib/ui-classes";

type Props = {
  searchParams?: Promise<{ cancelled?: string }>;
};

export default async function Home({ searchParams }: Props) {
  const ctx = await resolveRequestContext();

  if (ctx.kind === "unknown-domain") {
    return null;
  }

  if (ctx.kind === "platform") {
    await requirePlatformAdminPage();
    const accounts = await listAccountsWithDomains();
    return <PlatformAccounts accounts={accounts} />;
  }

  const sp = (await searchParams) ?? {};
  if (sp.cancelled === "1") {
    return (
      <>
        <div className="mx-auto w-full max-w-6xl px-4 pt-8 sm:px-6">
          <p className={panelMuted}>
            Your appointment was cancelled. You can book again below.
          </p>
        </div>
        <TenantBookView
          shopId={ctx.shop.id}
          shopSlug={ctx.shop.slug}
          shopName={ctx.shop.name}
          shopTagline={ctx.shop.tagline}
        />
      </>
    );
  }

  return (
    <TenantBookView
      shopId={ctx.shop.id}
      shopSlug={ctx.shop.slug}
      shopName={ctx.shop.name}
      shopTagline={ctx.shop.tagline}
    />
  );
}
