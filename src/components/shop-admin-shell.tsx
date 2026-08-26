import Link from "next/link";
import type { OwnerSession } from "@/lib/owner-auth";
import { signOutOwner } from "@/app/actions/owner-auth";
import { endOwnerImpersonation } from "@/app/actions/impersonate";
import { AdminSettingsMenu } from "@/components/admin-settings-menu";
import { AdminShellFrame } from "@/components/admin-shell-frame";
import { BrandMark } from "@/components/brand-mark";
import type { MerchantType } from "@/lib/merchant-types";
import type { ShopFeatures } from "@/lib/shop-features";
import { btn, navLink } from "@/lib/ui-classes";

export function ShopAdminShell(props: {
  shopName: string;
  merchantType: MerchantType;
  features: ShopFeatures;
  ownerSession: OwnerSession;
  children: React.ReactNode;
}) {
  const { shopName, features, ownerSession, children } = props;
  const impersonating = Boolean(ownerSession.impersonatedBy);

  const settingsLinks = [
    { href: "/admin/settings", label: "General settings" },
    ...(features.scheduling
      ? [
          { href: "/admin/availability", label: "Availability" },
          { href: "/admin/staff", label: "Staff" },
          { href: "/admin/services", label: "Services" },
        ]
      : []),
    ...(features.payments ? [{ href: "/admin/payments", label: "Payments" }] : []),
    { href: "/admin/domain", label: "Domain" },
  ];

  const header = (
    <header className="z-10 shrink-0 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90">
      {impersonating ? (
        <div className="border-b border-amber-200 bg-amber-50 px-4 py-2 text-center text-sm text-amber-950 dark:border-amber-900/50 dark:bg-amber-950/50 dark:text-amber-100 sm:px-6">
          Support mode: viewing <span className="font-medium">{shopName}</span> as the owner
          {ownerSession.impersonatedBy ? (
            <>
              {" "}
              (signed in as platform {ownerSession.impersonatedBy})
            </>
          ) : null}
          .{" "}
          <form action={endOwnerImpersonation} className="inline">
            <button type="submit" className="font-medium underline underline-offset-2">
              End session & return to platform
            </button>
          </form>
        </div>
      ) : null}
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <Link
            href="/admin"
            className="flex min-w-0 shrink-0 items-center gap-2 rounded-lg outline-offset-2 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zinc-400"
          >
            <BrandMark />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {shopName}
              </p>
              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                {impersonating ? "Admin (support)" : "Admin"}
              </p>
            </div>
          </Link>
          <nav
            className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2"
            aria-label="Admin"
          >
            <Link href="/admin" className={navLink}>
              Dashboard
            </Link>
            {features.scheduling ? (
              <Link href="/admin/schedule" className={navLink}>
                Schedule
              </Link>
            ) : null}
            {features.memberships ? (
              <Link href="/admin/plans" className={navLink}>
                Plans
              </Link>
            ) : null}
            {features.events ? (
              <Link href="/admin/events" className={navLink}>
                Events
              </Link>
            ) : null}
            <Link href="/admin/storefront" className={navLink}>
              Storefront
            </Link>
            <AdminSettingsMenu links={settingsLinks} />
            <span className="mx-1 hidden h-4 w-px bg-zinc-200 sm:block dark:bg-zinc-800" />
            <Link href="/" className={navLink}>
              View site
            </Link>
            <span className="hidden max-w-[10rem] truncate text-xs text-zinc-500 lg:block dark:text-zinc-400">
              {ownerSession.email}
            </span>
            {impersonating ? (
              <form action={endOwnerImpersonation}>
                <button type="submit" className={btn}>
                  End support
                </button>
              </form>
            ) : (
              <form action={signOutOwner}>
                <button type="submit" className={btn}>
                  Sign out
                </button>
              </form>
            )}
          </nav>
        </div>
      </div>
    </header>
  );

  const footer = (
    <footer className="shrink-0 border-t border-zinc-200/80 bg-white py-4 dark:border-zinc-800/80 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          © {new Date().getFullYear()} {shopName}
        </p>
      </div>
    </footer>
  );

  return (
    <AdminShellFrame header={header} footer={footer}>
      {children}
    </AdminShellFrame>
  );
}

export function ShopAdminLoginShell(props: {
  shopName: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex min-h-screen flex-col font-sans">
      <header className="border-b border-zinc-200/80 bg-white dark:border-zinc-800/80 dark:bg-zinc-950">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link href="/" className="flex items-center gap-2">
            <BrandMark />
            <span className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              {props.shopName}
            </span>
          </Link>
          <Link href="/" className={navLink}>
            Back to site
          </Link>
        </div>
      </header>
      <div className="flex flex-1 flex-col">{props.children}</div>
    </div>
  );
}
