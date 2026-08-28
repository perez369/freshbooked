"use client";

import Link from "next/link";
import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createPageAction,
  deletePageAction,
  updatePageAction,
  type PageFormState,
} from "@/app/actions/pages";
import type { ShopPageDto } from "@/lib/shop-pages";
import { shopPagePublicPath } from "@/lib/shop-pages";
import { btn, btnSm, card, input, labelUpper, navLink, pageSubtitle, pageTitle } from "@/lib/ui-classes";

function PageEditor(props: {
  page: ShopPageDto;
  activeThemeId: string;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [state, action, pending] = useActionState(
    updatePageAction.bind(null, props.page.id),
    {} as PageFormState,
  );
  const [deletePending, startDelete] = useTransition();

  useEffect(() => {
    if (state.ok) {
      props.onSaved();
      router.refresh();
    }
  }, [state.ok, props, router]);

  return (
    <form action={action} className={`${card} space-y-3 p-4`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">{props.page.title}</h2>
          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
            {shopPagePublicPath(props.page.slug)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            href={`/admin/storefront/${props.activeThemeId}/pages/${props.page.id}/blocks`}
            className={btnSm}
          >
            Edit content
          </Link>
          {props.page.visible ? (
            <Link href={shopPagePublicPath(props.page.slug)} className={btnSm} target="_blank">
              View
            </Link>
          ) : null}
        </div>
      </div>

      <label>
        <span className={labelUpper}>Title</span>
        <input name="title" defaultValue={props.page.title} className={input} required />
      </label>
      <label>
        <span className={labelUpper}>URL slug</span>
        <input name="slug" defaultValue={props.page.slug} className={input} required />
      </label>
      <label>
        <span className={labelUpper}>Meta title</span>
        <input
          name="metaTitle"
          defaultValue={props.page.metaTitle ?? ""}
          className={input}
          placeholder="Optional SEO title"
        />
      </label>
      <label>
        <span className={labelUpper}>Meta description</span>
        <textarea
          name="metaDescription"
          defaultValue={props.page.metaDescription ?? ""}
          className={input}
          rows={2}
          placeholder="Optional SEO description"
        />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="visible" defaultChecked={props.page.visible} className="h-4 w-4" />
        Visible on storefront
      </label>

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-green-700">Saved.</p> : null}

      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={btnSm}>
          {pending ? "Saving…" : "Save page"}
        </button>
        <button
          type="button"
          disabled={deletePending}
          className="text-sm text-red-600 hover:underline"
          onClick={() =>
            startDelete(async () => {
              await deletePageAction(props.page.id);
              props.onSaved();
              router.refresh();
            })
          }
        >
          Delete page
        </button>
      </div>
    </form>
  );
}

function CreatePageForm(props: { onCreated: () => void }) {
  const router = useRouter();
  const [state, action, pending] = useActionState(createPageAction, {} as PageFormState);

  useEffect(() => {
    if (state.ok) {
      props.onCreated();
      router.refresh();
    }
  }, [state.ok, props, router]);

  return (
    <form action={action} className={`${card} space-y-3 p-4`}>
      <h2 className="text-base font-semibold text-zinc-900 dark:text-zinc-50">New page</h2>
      <label>
        <span className={labelUpper}>Title</span>
        <input name="title" className={input} placeholder="About us" required />
      </label>
      <label>
        <span className={labelUpper}>URL slug</span>
        <input name="slug" className={input} placeholder="about-us (optional)" />
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="visible" defaultChecked className="h-4 w-4" />
        Visible on storefront
      </label>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Creating…" : "Create page"}
      </button>
    </form>
  );
}

export function AdminPagesPage(props: {
  pages: ShopPageDto[];
  activeThemeId: string;
}) {
  const router = useRouter();
  const [showCreate, setShowCreate] = useState(false);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-6 sm:px-6">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Link href="/admin/storefront" className={`${navLink} -ml-2.5 inline-flex`}>
            ← Back to storefront
          </Link>
          <h1 className={`${pageTitle} mt-2`}>Pages</h1>
          <p className={pageSubtitle}>
            Create custom storefront pages with their own block layout. Link to them from navigation
            menus.
          </p>
        </div>
        {!showCreate ? (
          <button type="button" onClick={() => setShowCreate(true)} className={btn}>
            Add page
          </button>
        ) : null}
      </div>

      {showCreate ? (
        <div className="mb-6">
          <CreatePageForm
            onCreated={() => {
              setShowCreate(false);
              router.refresh();
            }}
          />
        </div>
      ) : null}

      {props.pages.length === 0 ? (
        <p className="text-sm text-zinc-600 dark:text-zinc-400">
          No pages yet. Create one to build a custom About, FAQ, or landing page.
        </p>
      ) : (
        <div className="space-y-4">
          {props.pages.map((page) => (
            <PageEditor
              key={page.id}
              page={page}
              activeThemeId={props.activeThemeId}
              onSaved={() => router.refresh()}
            />
          ))}
        </div>
      )}
    </div>
  );
}
