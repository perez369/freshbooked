"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteThemeAction,
  duplicateThemeAction,
  exportThemeZipAction,
  importThemeZipAction,
  publishThemeLiveAction,
  renameThemeAction,
  type ThemesActionState,
} from "@/app/actions/themes";
import type { ShopThemeListItem } from "@/lib/shop-theme";
import { btn, btnSm, card, navLink, pageSubtitle, pageTitle } from "@/lib/ui-classes";

function downloadBase64Zip(filename: string, base64: string) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  const blob = new Blob([bytes], { type: "application/zip" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export function AdminStorefrontThemesPage(props: { themes: ShopThemeListItem[] }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [importState, importAction, importPending] = useActionState(
    importThemeZipAction,
    {} as ThemesActionState,
  );
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (importState.ok) {
      setMessage("Theme imported.");
      setError(null);
      router.refresh();
    } else if (importState.error) {
      setError(importState.error);
    }
  }, [importState, router]);

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/admin/storefront" className={`${navLink} -ml-2.5 inline-flex`}>
            ← Back to storefront
          </Link>
          <h1 className={`${pageTitle} mt-2`}>Themes</h1>
          <p className={pageSubtitle}>
            Install, duplicate, and publish themes. Edit homepage blocks or Liquid code per theme.
          </p>
        </div>
        <form action={importAction} className="flex flex-wrap items-center gap-2">
          <input
            type="file"
            name="file"
            accept=".zip,application/zip"
            className="max-w-[14rem] text-sm file:mr-2 file:rounded-lg file:border-0 file:bg-zinc-100 file:px-3 file:py-1.5 file:text-sm dark:file:bg-zinc-800"
            required
          />
          <button type="submit" disabled={importPending} className={btn}>
            {importPending ? "Importing…" : "Import zip"}
          </button>
        </form>
      </div>

      {message ? (
        <p className="mb-4 text-sm text-green-700 dark:text-green-400">{message}</p>
      ) : null}
      {error ? (
        <p className="mb-4 text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {props.themes.map((theme) => (
          <ThemeCard
            key={theme.id}
            theme={theme}
            busy={pending}
            onMessage={(msg, isError) => {
              if (isError) {
                setError(msg);
                setMessage(null);
              } else {
                setMessage(msg);
                setError(null);
              }
            }}
            startTransition={startTransition}
          />
        ))}
      </div>
    </div>
  );
}

function ThemeCard(props: {
  theme: ShopThemeListItem;
  busy: boolean;
  onMessage: (msg: string, isError?: boolean) => void;
  startTransition: (fn: () => void) => void;
}) {
  const router = useRouter();
  const { theme } = props;
  const [renaming, setRenaming] = useState(false);
  const [name, setName] = useState(theme.name);

  function run(action: () => Promise<void>) {
    props.startTransition(() => {
      void action();
    });
  }

  return (
    <article className={`${card} flex flex-col overflow-hidden p-0`}>
      <div
        className="relative h-28 border-b border-zinc-200 dark:border-zinc-800"
        style={{ background: theme.previewBackground }}
      >
        <div className="absolute inset-x-4 top-4 h-3 rounded-full bg-black/5 dark:bg-white/10" />
        <div className="absolute inset-x-4 top-10 space-y-2">
          <div
            className="h-2 w-1/2 rounded-full"
            style={{ background: theme.previewPrimary }}
          />
          <div className="h-2 w-3/4 rounded-full bg-black/10 dark:bg-white/15" />
          <div className="h-2 w-2/5 rounded-full bg-black/10 dark:bg-white/15" />
        </div>
        {theme.isActive ? (
          <span className="absolute right-3 top-3 rounded-md bg-zinc-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-white dark:bg-zinc-100 dark:text-zinc-900">
            Live
          </span>
        ) : null}
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4">
        {renaming ? (
          <form
            className="flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              run(async () => {
                const result = await renameThemeAction(theme.id, name);
                if (result.error) {
                  props.onMessage(result.error, true);
                  return;
                }
                setRenaming(false);
                props.onMessage("Theme renamed.");
                router.refresh();
              });
            }}
          >
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="min-w-0 flex-1 rounded-lg border border-zinc-200 bg-white px-2 py-1.5 text-sm dark:border-zinc-700 dark:bg-zinc-950"
              autoFocus
            />
            <button type="submit" className={btnSm} disabled={props.busy}>
              Save
            </button>
            <button
              type="button"
              className={btnSm}
              onClick={() => {
                setName(theme.name);
                setRenaming(false);
              }}
            >
              Cancel
            </button>
          </form>
        ) : (
          <div>
            <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">
              {theme.name}
            </h2>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
              Based on {theme.themeName}
              {theme.hasUnpublishedChanges ? " · Unpublished changes" : ""}
            </p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-2">
          <Link
            href={`/admin/storefront/${theme.id}/blocks`}
            className={`${btnSm} text-center`}
          >
            Blocks
          </Link>
          <Link
            href={`/admin/storefront/${theme.id}/code`}
            className={`${btnSm} text-center`}
          >
            Code
          </Link>
        </div>

        <div className="mt-auto flex flex-wrap gap-1.5 border-t border-zinc-100 pt-3 dark:border-zinc-800">
          {!theme.isActive ? (
            <button
              type="button"
              disabled={props.busy}
              className={btnSm}
              onClick={() =>
                run(async () => {
                  const result = await publishThemeLiveAction(theme.id);
                  if (result.error) {
                    props.onMessage(result.error, true);
                    return;
                  }
                  props.onMessage("Theme published to live site.");
                  router.refresh();
                })
              }
            >
              Publish
            </button>
          ) : (
            <span className="inline-flex items-center px-2 text-xs text-zinc-500">
              Current live theme
            </span>
          )}
          <button
            type="button"
            disabled={props.busy}
            className={btnSm}
            onClick={() => setRenaming(true)}
          >
            Rename
          </button>
          <button
            type="button"
            disabled={props.busy}
            className={btnSm}
            onClick={() =>
              run(async () => {
                const result = await duplicateThemeAction(theme.id);
                if (result.error) {
                  props.onMessage(result.error, true);
                  return;
                }
                props.onMessage("Theme duplicated.");
                router.refresh();
              })
            }
          >
            Duplicate
          </button>
          <button
            type="button"
            disabled={props.busy}
            className={btnSm}
            onClick={() =>
              run(async () => {
                const result = await exportThemeZipAction(theme.id);
                if (result.error || !result.base64 || !result.filename) {
                  props.onMessage(result.error ?? "Export failed.", true);
                  return;
                }
                downloadBase64Zip(result.filename, result.base64);
                props.onMessage("Theme exported.");
              })
            }
          >
            Export
          </button>
          {!theme.isActive ? (
            <button
              type="button"
              disabled={props.busy}
              className={`${btnSm} text-red-600 dark:text-red-400`}
              onClick={() =>
                run(async () => {
                  if (!window.confirm(`Delete “${theme.name}”? This cannot be undone.`)) {
                    return;
                  }
                  const result = await deleteThemeAction(theme.id);
                  if (result.error) {
                    props.onMessage(result.error, true);
                    return;
                  }
                  props.onMessage("Theme deleted.");
                  router.refresh();
                })
              }
            >
              Delete
            </button>
          ) : null}
        </div>
      </div>
    </article>
  );
}
