"use client";

import Link from "next/link";
import { StorefrontCodeEditor } from "@/components/storefront-code-editor";
import type { BlockCodeDto } from "@/lib/storefront-block-code";
import { navLink, pageSubtitle, pageTitle } from "@/lib/ui-classes";

export function AdminStorefrontCodePage(props: {
  shopThemeId: string;
  themeName: string;
  blockCodes: BlockCodeDto[];
  sharedCssSource: string;
}) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 py-6 sm:px-6">
      <div className="mb-6 shrink-0">
        <Link href="/admin/storefront/themes" className={`${navLink} -ml-2.5 inline-flex`}>
          ← Back to themes
        </Link>
        <h1 className={`${pageTitle} mt-2`}>Code · {props.themeName}</h1>
        <p className={pageSubtitle}>
          Edit files under <code className="text-xs">sections/</code>,{" "}
          <code className="text-xs">schemas/</code>, and <code className="text-xs">styles/</code>.
          Use <code className="text-xs">{"{{ stylesheets }}"}</code> in layout.liquid.
        </p>
      </div>
      <div className="min-h-[32rem] flex-1 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-950 sm:p-5">
        <StorefrontCodeEditor
          codes={props.blockCodes}
          sharedCssSource={props.sharedCssSource}
          shopThemeId={props.shopThemeId}
        />
      </div>
    </div>
  );
}
