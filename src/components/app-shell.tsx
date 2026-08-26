import Link from "next/link";
import type { RequestContext } from "@/lib/request-context";
import type { PlatformSession } from "@/lib/platform-auth";
import { signOutPlatform } from "@/app/actions/auth";
import { navLink, pageMain, btn } from "@/lib/ui-classes";
import { BrandMark } from "@/components/brand-mark";

function SiteFooter(props: { showLegalLinks?: boolean }) {
  return (
    <footer className="mt-auto border-t border-zinc-200/80 bg-white py-4 dark:border-zinc-800/80 dark:bg-zinc-950">
      <div className="mx-auto max-w-6xl px-4 text-center sm:px-6">
        {props.showLegalLinks ? (
          <nav
            className="mb-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400"
            aria-label="Legal"
          >
            <Link href="/terms" className="underline hover:text-zinc-700 dark:hover:text-zinc-200">
              Terms of Service
            </Link>
            <Link href="/privacy" className="underline hover:text-zinc-700 dark:hover:text-zinc-200">
              Privacy Policy
            </Link>
          </nav>
        ) : null}
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          © {new Date().getFullYear()} FreshBooked
        </p>
      </div>
    </footer>
  );
}

function ShellHeader(props: {
  title: string;
  subtitle?: string;
  href?: string;
  nav?: React.ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-zinc-200/80 bg-white/90 backdrop-blur-md dark:border-zinc-800/80 dark:bg-zinc-950/90">
      <div className="mx-auto max-w-6xl px-4 py-3 sm:px-6">
        <div className="flex items-center justify-between gap-4">
          <Link
            href={props.href ?? "/"}
            className="flex min-w-0 shrink-0 items-center gap-2 rounded-lg outline-offset-2 hover:opacity-90 focus-visible:outline focus-visible:outline-2 focus-visible:outline-zinc-400"
          >
            <BrandMark />
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
                {props.title}
              </p>
              {props.subtitle ? (
                <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                  {props.subtitle}
                </p>
              ) : null}
            </div>
          </Link>
          {props.nav ? (
            <nav className="flex shrink-0 items-center gap-2" aria-label="Main">
              {props.nav}
            </nav>
          ) : null}
        </div>
      </div>
    </header>
  );
}

export function AppShell(props: {
  context: RequestContext;
  platformSession: PlatformSession | null;
  pathname?: string;
  children: React.ReactNode;
}) {
  const { context, platformSession, pathname, children } = props;
  const showLegalLinks = pathname === "/login";

  if (context.kind === "unknown-domain") {
    return (
      <div className="flex min-h-screen flex-col font-sans">
        <ShellHeader title="FreshBooked" subtitle="Platform" />
        <main className={pageMain}>
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
              Domain not connected
            </h1>
            <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
              <span className="font-mono">{context.host}</span> is not registered on this server.
              Add it from the platform admin if you own this account.
            </p>
          </div>
        </main>
        <SiteFooter showLegalLinks={showLegalLinks} />
      </div>
    );
  }

  if (context.kind === "platform") {
    return (
      <div className="flex min-h-screen flex-col font-sans">
        <ShellHeader
          title="FreshBooked"
          subtitle="Platform"
          nav={
            platformSession ? (
              <>
                <span className="hidden max-w-[12rem] truncate text-xs text-zinc-500 sm:block dark:text-zinc-400">
                  {platformSession.email}
                </span>
                <form action={signOutPlatform}>
                  <button type="submit" className={btn}>
                    Sign out
                  </button>
                </form>
              </>
            ) : (
              <Link href="/login" className={navLink}>
                Sign in
              </Link>
            )
          }
        />
        <div className="flex flex-1 flex-col">{children}</div>
        <SiteFooter showLegalLinks={showLegalLinks} />
      </div>
    );
  }

  return null;
}
