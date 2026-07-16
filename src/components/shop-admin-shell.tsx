import Link from "next/link";
import type { OwnerSession } from "@/lib/owner-auth";
import { signOutOwner } from "@/app/actions/owner-auth";
import { BrandMark } from "@/components/brand-mark";
import { isContentCreatorMerchant, type MerchantType } from "@/lib/merchant-types";
import { btn, navLink } from "@/lib/ui-classes";

export function ShopAdminShell(props: {
  shopName: string;
  merchantType: MerchantType;
  ownerSession: OwnerSession;
  children: React.ReactNode;
  fillViewport?: boolean;
}) {
  const { shopName, merchantType, ownerSession, children, fillViewport = false } = props;
  const isContentCreator = isContentCreatorMerchant(merchantType);

  return (
    <div
      className={
        fillViewport
          ? "flex h-dvh flex-col overflow-hidden font-sans"
          : "flex min-h-screen flex-col font-sans"
      }
    >
      <header className="z-10 shrink-0 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90">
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
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">Admin</p>
              </div>
            </Link>
            <nav
              className="flex flex-wrap items-center gap-1.5 sm:justify-end sm:gap-2"
              aria-label="Admin"
            >
              <Link href="/admin" className={navLink}>
                Dashboard
              </Link>
              {isContentCreator ? (
                <>
                  <Link href="/admin/plans" className={navLink}>
                    Plans
                  </Link>
                  <Link href="/admin/events" className={navLink}>
                    Events
                  </Link>
                  <Link href="/admin/content" className={navLink}>
                    Content
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/admin/schedule" className={navLink}>
                    Schedule
                  </Link>
                  <Link href="/admin/availability" className={navLink}>
                    Availability
                  </Link>
                  <Link href="/admin/staff" className={navLink}>
                    Staff
                  </Link>
                  <Link href="/admin/services" className={navLink}>
                    Services
                  </Link>
                  <Link href="/admin/content" className={navLink}>
                    Content
                  </Link>
                </>
              )}
              <Link href="/admin/storefront" className={navLink}>
                Storefront
              </Link>
              <span className="mx-1 hidden h-4 w-px bg-zinc-200 sm:block dark:bg-zinc-800" />
              <Link href="/" className={navLink}>
                View site
              </Link>
              <span className="hidden max-w-[10rem] truncate text-xs text-zinc-500 lg:block dark:text-zinc-400">
                {ownerSession.email}
              </span>
              <form action={signOutOwner}>
                <button type="submit" className={btn}>
                  Sign out
                </button>
              </form>
            </nav>
          </div>
        </div>
      </header>
      <div
        className={
          fillViewport
            ? "flex min-h-0 flex-1 flex-col overflow-hidden"
            : "flex flex-1 flex-col"
        }
      >
        {children}
      </div>
      <footer className="shrink-0 border-t border-zinc-200/80 bg-white py-4 dark:border-zinc-800/80 dark:bg-zinc-950">
        <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            © {new Date().getFullYear()} {shopName}
          </p>
        </div>
      </footer>
    </div>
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
