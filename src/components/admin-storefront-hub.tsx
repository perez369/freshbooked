import Link from "next/link";
import type { ShopThemeListItem } from "@/lib/shop-theme";
import { btnSm, card, cardText, cardTitle, navLink, pageSubtitle, pageTitle } from "@/lib/ui-classes";

export function AdminStorefrontHubPage(props: {
  activeTheme: ShopThemeListItem | null;
  pageCount: number;
}) {
  const { activeTheme, pageCount } = props;

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <div className="mb-6">
        <Link href="/admin" className={`${navLink} -ml-2.5 inline-flex`}>
          ← Back to dashboard
        </Link>
        <h1 className={`${pageTitle} mt-2`}>Storefront</h1>
        <p className={pageSubtitle}>
          Manage your live theme and custom pages for your public site.
        </p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <article className={`${card} flex flex-col overflow-hidden p-0`}>
          {activeTheme ? (
            <>
              <div
                className="relative h-28 border-b border-zinc-200 dark:border-zinc-800"
                style={{ background: activeTheme.previewBackground }}
              >
                <div className="absolute inset-x-4 top-4 h-3 rounded-full bg-black/5 dark:bg-white/10" />
                <div className="absolute inset-x-4 top-10 space-y-2">
                  <div
                    className="h-2 w-1/2 rounded-full"
                    style={{ background: activeTheme.previewPrimary }}
                  />
                  <div className="h-2 w-3/4 rounded-full bg-black/10 dark:bg-white/15" />
                  <div className="h-2 w-2/5 rounded-full bg-black/10 dark:bg-white/15" />
                </div>
                <span className="absolute right-3 top-3 rounded-md bg-zinc-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white dark:bg-zinc-100 dark:text-zinc-900">
                  Live
                </span>
              </div>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div>
                  <h2 className={cardTitle}>{activeTheme.name}</h2>
                  <p className={cardText}>
                    {activeTheme.themeName}
                    {activeTheme.hasUnpublishedChanges ? " · Unpublished draft changes" : ""}
                  </p>
                </div>
                <div className="mt-auto flex flex-wrap gap-2">
                  <Link href="/admin/storefront/themes" className={btnSm}>
                    Manage themes
                  </Link>
                  <Link
                    href={`/admin/storefront/${activeTheme.id}/blocks`}
                    className={btnSm}
                  >
                    Edit homepage
                  </Link>
                </div>
              </div>
            </>
          ) : (
            <div className="flex flex-1 flex-col gap-3 p-4">
              <h2 className={cardTitle}>Theme</h2>
              <p className={cardText}>No live theme installed yet.</p>
              <Link href="/admin/storefront/themes" className={`${btnSm} self-start`}>
                Manage themes
              </Link>
            </div>
          )}
        </article>

        <Link
          href="/admin/pages"
          className={`${card} flex flex-col transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <h2 className={cardTitle}>Pages</h2>
          <p className={cardText}>
            {pageCount === 0
              ? "Create custom pages like About or FAQ with their own block layout."
              : `${pageCount} custom page${pageCount === 1 ? "" : "s"}. Add content blocks and link from menus.`}
          </p>
          <span className={`${btnSm} mt-auto self-start`}>Manage pages</span>
        </Link>
      </div>
    </div>
  );
}
