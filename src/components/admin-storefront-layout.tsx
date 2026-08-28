"use client";

import { useActionState, useCallback, useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addStorefrontBlock,
  removeStorefrontBlock,
  saveStorefrontLayoutOrder,
  toggleStorefrontBlockVisibility,
} from "@/app/actions/storefront-layout";
import {
  addContentBlock,
  type ContentBlockFormState,
} from "@/app/actions/storefront";
import {
  discardThemeDraft,
  publishTheme,
  saveThemeDraft,
} from "@/app/actions/theme";
import { StorefrontBlocksView } from "@/components/storefront-blocks-view";
import {
  StorefrontBlockSettingsPanel,
  type LayoutContentBlock,
  type ShopBlockCopySettings,
} from "@/components/storefront-block-settings-panel";
import { SchemaDrivenBlockSettings } from "@/components/schema-driven-block-settings";
import { StorefrontMenusEditor } from "@/components/storefront-menus-editor";
import { StorefrontSiteSettingsPanel } from "@/components/storefront-site-settings-panel";
import type { StorefrontLayoutItem, StorefrontBlockType } from "@/lib/storefront-blocks";
import {
  layoutItemDescription,
  layoutItemLabel,
  STOREFRONT_BLOCK_DESCRIPTIONS,
  STOREFRONT_BLOCK_LABELS,
} from "@/lib/storefront-blocks";
import type { BlockCodeDto } from "@/lib/storefront-block-code";
import type { StorefrontBlockRenderOutput } from "@/lib/storefront-block-liquid-render";
import { CONTENT_BLOCK_KINDS } from "@/lib/content-block-kinds";
import type { MediaAssetDto } from "@/lib/shop-media";
import { resolveThemeMediaFields } from "@/lib/shop-media";
import type { ShopThemeState } from "@/lib/shop-theme";
import type { StorefrontPreviewData } from "@/lib/storefront-preview-data";
import type { MenuDto } from "@/lib/storefront-menus";
import { themePrimaryColor, type ThemeSettings } from "@/lib/storefront-theme";
import {
  badge,
  btn,
  btnSm,
  cardText,
  input,
  labelUpper,
  navLink,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type ContentOption = { id: string; title: string | null; kind: string };
type ContentPlanOption = { id: string; name: string };

type SidebarMode =
  | "list"
  | "block"
  | "site-settings"
  | "menus"
  | "layout-settings"
  | "add"
  | "add-content";

function DragHandle() {
  return (
    <span
      className="cursor-grab shrink-0 text-zinc-400 active:cursor-grabbing dark:text-zinc-500"
      aria-hidden
    >
      ⠿
    </span>
  );
}

function BlockTypeCard(props: {
  title: string;
  description: string;
  onClick: () => void;
  disabled?: boolean;
}) {
  return (
    <button
      type="button"
      disabled={props.disabled}
      onClick={props.onClick}
      className="w-full rounded-xl border border-zinc-200 bg-white px-3 py-3 text-left transition hover:border-zinc-300 disabled:opacity-50 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
    >
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">{props.title}</p>
      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{props.description}</p>
    </button>
  );
}

export function AdminStorefrontLayoutPage(props: {
  shopThemeId: string;
  shopPageId?: string | null;
  pageTitle?: string;
  backHref?: string;
  backLabel?: string;
  layout: StorefrontLayoutItem[];
  availableBuiltin: string[];
  availableContent: ContentOption[];
  previewData: StorefrontPreviewData;
  shopSettings: ShopBlockCopySettings;
  contentBlocks: Record<string, LayoutContentBlock>;
  plans: ContentPlanOption[];
  isContentCreator: boolean;
  theme: ShopThemeState;
  mediaAssets: MediaAssetDto[];
  menus: MenuDto[];
  shopPages: Array<{ slug: string; title: string; visible: boolean }>;
  blockCodes: BlockCodeDto[];
  liquidRender: StorefrontBlockRenderOutput;
}) {
  const router = useRouter();
  const [items, setItems] = useState(props.layout);
  const [theme, setTheme] = useState(props.theme);
  const [liquidRender, setLiquidRender] = useState(props.liquidRender);
  const [sidebarMode, setSidebarMode] = useState<SidebarMode>("list");
  const [selectedBlockId, setSelectedBlockId] = useState<string | null>(null);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const codeTitleByHandle = Object.fromEntries(
    props.blockCodes.map((c) => [c.handle, c.title]),
  );

  const [addContentState, addContentAction, addContentPending] = useActionState(
    addContentBlock,
    {} as ContentBlockFormState,
  );

  useEffect(() => {
    setLiquidRender(props.liquidRender);
  }, [props.liquidRender]);

  useEffect(() => {
    setItems(props.layout);
  }, [props.layout]);

  useEffect(() => {
    setTheme(props.theme);
  }, [props.theme]);

  useEffect(() => {
    if (addContentState.ok && addContentState.layoutBlockId) {
      setSelectedBlockId(addContentState.layoutBlockId);
      setSidebarMode("block");
      router.refresh();
    }
  }, [addContentState.ok, addContentState.layoutBlockId, router]);

  const selectedBlock = items.find((item) => item.id === selectedBlockId) ?? null;
  const siteSettingsActive = sidebarMode === "site-settings";
  const menusActive = sidebarMode === "menus";
  const layoutSettingsActive = sidebarMode === "layout-settings";
  const highlightedBlockId =
    siteSettingsActive || menusActive || layoutSettingsActive
      ? null
      : selectedBlockId ?? hoveredBlockId;
  const mediaLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const asset of props.mediaAssets) {
      if (asset.filename) map.set(asset.filename.toLowerCase(), asset.url);
      const base = asset.pathname.split("/").pop();
      if (base) map.set(base.toLowerCase(), asset.url);
    }
    return map;
  }, [props.mediaAssets]);

  const draftSettings = theme.draftSettings;
  const previewTheme = resolveThemeMediaFields(draftSettings, mediaLookup);
  const previewData = {
    ...props.previewData,
    theme: previewTheme,
    accentColor: themePrimaryColor(draftSettings),
  };
  const layoutCode =
    props.blockCodes.find((code) => code.handle === "layout") ?? null;

  function openBlock(blockId: string) {
    setSelectedBlockId(blockId);
    setSidebarMode("block");
    setError(null);
  }

  function openSiteSettings() {
    setSelectedBlockId(null);
    setSidebarMode("site-settings");
    setError(null);
  }

  function openMenus() {
    setSelectedBlockId(null);
    setSidebarMode("menus");
    setError(null);
  }

  function openLayoutSettings() {
    setSelectedBlockId(null);
    setSidebarMode("layout-settings");
    setError(null);
  }

  function backToList() {
    setSidebarMode("list");
    setSelectedBlockId(null);
    setError(null);
  }

  function handleBlockSettingsChange(blockId: string, settings: Record<string, unknown>) {
    setItems((prev) =>
      prev.map((item) => (item.id === blockId ? { ...item, settings } : item)),
    );
  }

  const persistOrder = useCallback((next: StorefrontLayoutItem[]) => {
    startTransition(async () => {
      const result = await saveStorefrontLayoutOrder(next.map((item) => item.id));
      if (result.error) {
        setError(result.error);
        setMessage(null);
      } else {
        setError(null);
        setMessage("Layout saved.");
      }
    });
  }, []);

  function handleDragStart(index: number) {
    setDragIndex(index);
    setDropIndex(index);
  }

  function handleDragOver(e: React.DragEvent, index: number) {
    e.preventDefault();
    if (dragIndex === null || dragIndex === index) return;
    setDropIndex(index);
  }

  function handleDrop(index: number) {
    if (dragIndex === null || dragIndex === index) {
      setDragIndex(null);
      setDropIndex(null);
      return;
    }

    const next = [...items];
    const [moved] = next.splice(dragIndex, 1);
    next.splice(index, 0, moved);
    setItems(next);
    setDragIndex(null);
    setDropIndex(null);
    persistOrder(next);
  }

  function handleToggle(id: string, visible: boolean) {
    startTransition(async () => {
      const result = await toggleStorefrontBlockVisibility(id, visible);
      if (result.error) {
        setError(result.error);
        return;
      }
      setItems((prev) => prev.map((item) => (item.id === id ? { ...item, visible } : item)));
      setMessage(visible ? "Block shown on storefront." : "Block hidden from storefront.");
      setError(null);
    });
  }

  function handleRemove(id: string) {
    startTransition(async () => {
      const result = await removeStorefrontBlock(id);
      if (result.error) {
        setError(result.error);
        return;
      }
      setItems((prev) => prev.filter((item) => item.id !== id));
      if (selectedBlockId === id) backToList();
      setMessage("Block removed from page.");
      setError(null);
    });
  }

  function handleAddBuiltin(blockType: string) {
    startTransition(async () => {
      const result = await addStorefrontBlock(
        blockType,
        undefined,
        props.shopThemeId,
        props.shopPageId ?? null,
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      if (result.blockId) {
        setSelectedBlockId(result.blockId);
        setSidebarMode("block");
      }
      router.refresh();
    });
  }

  function handleAddExistingContent(contentId: string) {
    startTransition(async () => {
      const result = await addStorefrontBlock(
        "content",
        contentId,
        props.shopThemeId,
        props.shopPageId ?? null,
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      setError(null);
      if (result.blockId) {
        setSelectedBlockId(result.blockId);
        setSidebarMode("block");
      }
      router.refresh();
    });
  }

  const editingCustomPage = Boolean(props.shopPageId);
  const listBackHref = props.backHref ?? "/admin/storefront";
  const listBackLabel = props.backLabel ?? "Back to storefront";

  const sidebarTitle =
    sidebarMode === "site-settings"
      ? "Theme settings"
      : sidebarMode === "layout-settings"
        ? "Page layout"
        : sidebarMode === "menus"
          ? "Navigation menus"
          : sidebarMode === "block" && selectedBlock
            ? layoutItemLabel(selectedBlock, codeTitleByHandle)
            : sidebarMode === "add"
              ? "Add block"
              : sidebarMode === "add-content"
                ? "New content block"
                : editingCustomPage
                  ? props.pageTitle ?? "Page"
                  : "Storefront";

  const sidebarSubtitle =
    sidebarMode === "list"
      ? editingCustomPage
        ? `Editing “${props.pageTitle ?? "Page"}” in “${theme.name}”. Click any section to edit.`
        : `Editing “${theme.name}”. Click any section to edit. Drag to reorder.`
      : sidebarMode === "site-settings"
        ? "Logo, colors, fonts, and CSS."
        : sidebarMode === "layout-settings"
          ? "Full-page chrome from layout.liquid / layout.schema."
          : sidebarMode === "menus"
            ? "Edit links for the header and footer navigation."
            : sidebarMode === "add"
              ? "Choose a block type to add to your page."
              : sidebarMode === "add-content"
                ? "Write your content — it will be added to the page."
                : "Edit this section using fields from its schema.";

  function handlePublish() {
    startTransition(async () => {
      const result = await publishTheme(props.shopThemeId);
      if (result.error) {
        setError(result.error);
        setMessage(null);
        return;
      }
      if (result.theme) setTheme(result.theme);
      setError(null);
      setMessage("Theme published to live site.");
      router.refresh();
    });
  }

  function handleDiscardDraft() {
    startTransition(async () => {
      const result = await discardThemeDraft(props.shopThemeId);
      if (result.error) {
        setError(result.error);
        setMessage(null);
        return;
      }
      if (result.theme) setTheme(result.theme);
      setError(null);
      setMessage("Draft discarded.");
      router.refresh();
    });
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-1 grid-rows-[minmax(0,45%)_minmax(0,1fr)] lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:grid-rows-1 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <aside className="flex min-h-0 flex-col overflow-hidden border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 lg:border-b-0 lg:border-r">
        <div className="shrink-0 border-b border-zinc-200 px-4 py-4 dark:border-zinc-800 sm:px-5">
          {sidebarMode !== "list" ? (
            <button
              type="button"
              onClick={backToList}
              className={`${navLink} -ml-2.5 inline-flex`}
            >
              ← Back
            </button>
          ) : (
            <Link href={listBackHref} className={`${navLink} -ml-2.5 inline-flex`}>
              ← {listBackLabel}
            </Link>
          )}
          <h1 className={`${pageTitle} mt-2`}>{sidebarTitle}</h1>
          <p className={pageSubtitle}>{sidebarSubtitle}</p>
          {theme.hasUnpublishedChanges ? (
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <span className={badge}>Unpublished changes</span>
              <button
                type="button"
                disabled={isPending}
                onClick={handlePublish}
                className={btnSm}
              >
                Publish theme
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleDiscardDraft}
                className="text-xs text-zinc-500 underline hover:text-zinc-800 dark:hover:text-zinc-200"
              >
                Discard draft
              </button>
            </div>
          ) : null}
          {message ? (
            <p className="mt-2 text-sm text-green-700 dark:text-green-400">{message}</p>
          ) : null}
          {error ? (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
          ) : null}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-5">
          {sidebarMode === "list" ? (
            <>
              <div className="mb-4">
                <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Site
                </p>
                <button
                  type="button"
                  onClick={openSiteSettings}
                  className="flex w-full items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-left transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-sm shadow-sm dark:bg-zinc-800">
                    ⚙
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      Theme settings
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                      Colors, fonts, layout, CSS
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={openLayoutSettings}
                  className="mt-2 flex w-full items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-left transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-sm shadow-sm dark:bg-zinc-800">
                    ▦
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      Page layout
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                      Full-page layout.liquid settings
                    </span>
                  </span>
                </button>
                <button
                  type="button"
                  onClick={openMenus}
                  className="mt-2 flex w-full items-start gap-3 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-3 text-left transition hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900/60 dark:hover:border-zinc-700"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white text-sm shadow-sm dark:bg-zinc-800">
                    ☰
                  </span>
                  <span className="min-w-0">
                    <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-50">
                      Navigation menus
                    </span>
                    <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                      Header and footer links
                    </span>
                  </span>
                </button>
              </div>

              <p className="mb-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                Page sections
              </p>

              {items.length === 0 ? (
                <p className="text-sm text-zinc-500 dark:text-zinc-400">No sections yet.</p>
              ) : (
                <ul className="space-y-2">
                  {items.map((item, index) => (
                    <li
                      key={item.id}
                      draggable
                      role="button"
                      tabIndex={0}
                      onDragStart={() => handleDragStart(index)}
                      onDragEnd={() => {
                        setDragIndex(null);
                        setDropIndex(null);
                      }}
                      onClick={() => openBlock(item.id)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          openBlock(item.id);
                        }
                      }}
                      onDragOver={(e) => handleDragOver(e, index)}
                      onDrop={() => handleDrop(index)}
                      onMouseEnter={() => setHoveredBlockId(item.id)}
                      onMouseLeave={() => setHoveredBlockId(null)}
                      className={`group relative cursor-pointer rounded-xl border bg-white p-2.5 transition dark:bg-zinc-900 ${
                        selectedBlockId === item.id
                          ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                          : dropIndex === index && dragIndex !== null && dragIndex !== index
                            ? "border-zinc-400 dark:border-zinc-500"
                            : hoveredBlockId === item.id
                              ? "border-zinc-400 dark:border-zinc-500"
                              : "border-zinc-200 dark:border-zinc-800"
                      } ${!item.visible ? "opacity-60" : ""}`}
                    >
                      <div className="flex items-start gap-2 pr-24">
                        <DragHandle />
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                              {layoutItemLabel(item, codeTitleByHandle)}
                            </p>
                            <span className={badge}>
                              {STOREFRONT_BLOCK_LABELS[item.blockType] || item.blockType}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                            {layoutItemDescription(item)}
                          </p>
                        </div>
                      </div>
                      <div
                        className={`absolute right-2 bottom-2 flex items-center gap-1 rounded-lg border border-zinc-200 bg-white/95 p-1 shadow-sm backdrop-blur transition-opacity dark:border-zinc-700 dark:bg-zinc-900/95 ${
                          selectedBlockId === item.id
                            ? "opacity-100"
                            : "opacity-0 group-hover:opacity-100 group-focus-within:opacity-100"
                        }`}
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggle(item.id, !item.visible)}
                          title={item.visible ? "Hide block" : "Show block"}
                          aria-label={item.visible ? "Hide block" : "Show block"}
                          className="rounded-md p-1.5 text-zinc-600 transition hover:bg-zinc-100 hover:text-zinc-900 disabled:opacity-50 dark:text-zinc-300 dark:hover:bg-zinc-800 dark:hover:text-zinc-100"
                        >
                          {item.visible ? (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M3 3l18 18" />
                              <path d="M10.6 10.6a2 2 0 0 0 2.8 2.8" />
                              <path d="M9.9 4.2A10.9 10.9 0 0 1 12 4c5 0 9.3 3.1 11 8-1 2.9-3.1 5.2-5.8 6.5" />
                              <path d="M6.6 6.7A11 11 0 0 0 1 12a10.8 10.8 0 0 0 4.3 5.4" />
                            </svg>
                          ) : (
                            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                              <path d="M1 12c1.7-4.9 6-8 11-8s9.3 3.1 11 8c-1.7 4.9-6 8-11 8S2.7 16.9 1 12Z" />
                              <circle cx="12" cy="12" r="3" />
                            </svg>
                          )}
                        </button>
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleRemove(item.id)}
                          title="Remove block"
                          aria-label="Remove block"
                          className="rounded-md p-1.5 text-red-600 transition hover:bg-red-50 disabled:opacity-50 dark:text-red-400 dark:hover:bg-red-950/40"
                        >
                          <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2">
                            <path d="M3 6h18" />
                            <path d="M8 6V4h8v2" />
                            <path d="M19 6l-1 14H6L5 6" />
                            <path d="M10 11v6M14 11v6" />
                          </svg>
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}

              {isPending ? (
                <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">Saving…</p>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  setSidebarMode("add");
                  setError(null);
                }}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-zinc-300 px-3 py-3 text-sm font-medium text-zinc-700 transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:text-zinc-300 dark:hover:border-zinc-600 dark:hover:bg-zinc-900"
              >
                <span className="text-lg leading-none">+</span>
                Add block
              </button>
            </>
          ) : null}

          {sidebarMode === "site-settings" ? (
            <StorefrontSiteSettingsPanel
              theme={theme}
              shopThemeId={props.shopThemeId}
              mediaAssets={props.mediaAssets}
              menus={props.menus}
              onThemeChange={setTheme}
            />
          ) : null}

          {sidebarMode === "layout-settings" ? (
            layoutCode ? (
              <SchemaDrivenBlockSettings
                blockCode={layoutCode}
                settings={theme.draftSettings.layoutSettings}
                mediaAssets={props.mediaAssets}
                onChange={(layoutSettings) => {
                  const nextDraft = {
                    ...theme.draftSettings,
                    layoutSettings: layoutSettings as ThemeSettings["layoutSettings"],
                  };
                  setTheme({
                    ...theme,
                    draftSettings: nextDraft,
                    hasUnpublishedChanges: true,
                  });
                }}
                persist={async (layoutSettings) => {
                  const nextDraft = {
                    ...theme.draftSettings,
                    layoutSettings: layoutSettings as ThemeSettings["layoutSettings"],
                  };
                  const fd = new FormData();
                  fd.set("shopThemeId", props.shopThemeId);
                  fd.set("settingsJson", JSON.stringify(nextDraft));
                  const result = await saveThemeDraft({}, fd);
                  if (result.theme) setTheme(result.theme);
                  if (result.error) setError(result.error);
                }}
              />
            ) : (
              <p className={cardText}>
                Create layout.liquid in the Code editor to control the full page.
              </p>
            )
          ) : null}

          {sidebarMode === "menus" ? (
            <StorefrontMenusEditor menus={props.menus} pages={props.shopPages} />
          ) : null}

          {sidebarMode === "add" ? (
            <div className="space-y-2">
              <BlockTypeCard
                title="Custom content"
                description="Text, notices, hours, or policies — add as many as you need."
                onClick={() => setSidebarMode("add-content")}
              />
              {props.availableBuiltin.map((type) => (
                <BlockTypeCard
                  key={type}
                  title={
                    STOREFRONT_BLOCK_LABELS[type] ||
                    codeTitleByHandle[type] ||
                    type
                  }
                  description={
                    STOREFRONT_BLOCK_DESCRIPTIONS[type] ||
                    "Liquid block from the Code editor."
                  }
                  disabled={isPending}
                  onClick={() => handleAddBuiltin(type)}
                />
              ))}
              {props.availableContent.length > 0 ? (
                <>
                  <p className="pt-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Saved content not on page
                  </p>
                  {props.availableContent.map((c) => (
                    <BlockTypeCard
                      key={c.id}
                      title={c.title || "Untitled content"}
                      description="Add this saved block back to your page."
                      disabled={isPending}
                      onClick={() => handleAddExistingContent(c.id)}
                    />
                  ))}
                </>
              ) : null}
            </div>
          ) : null}

          {sidebarMode === "add-content" ? (
            <form
              action={addContentAction}
              className="space-y-3"
              key={addContentState.ok ? "added" : "form"}
            >
              <input type="hidden" name="shopThemeId" value={props.shopThemeId} />
              <label>
                <span className={labelUpper}>Type</span>
                <select name="kind" className={input} defaultValue="text">
                  {CONTENT_BLOCK_KINDS.map((k) => (
                    <option key={k.value} value={k.value}>
                      {k.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <span className={labelUpper}>Title (optional)</span>
                <input name="title" className={input} placeholder="About us" />
              </label>
              <label>
                <span className={labelUpper}>Content</span>
                <textarea
                  name="body"
                  rows={5}
                  required
                  className={input}
                  placeholder="Write your content here…"
                />
              </label>
              {props.isContentCreator && props.plans.length > 0 ? (
                <label>
                  <span className={labelUpper}>Required plan (optional)</span>
                  <select name="requiredPlanId" className={input} defaultValue="">
                    <option value="">Free — visible to everyone</option>
                    {props.plans.map((plan) => (
                      <option key={plan.id} value={plan.id}>
                        {plan.name} members only
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}
              {addContentState.error ? (
                <p className="text-sm text-red-600 dark:text-red-400">{addContentState.error}</p>
              ) : null}
              <button type="submit" disabled={addContentPending} className={btn}>
                {addContentPending ? "Adding…" : "Add to page"}
              </button>
            </form>
          ) : null}

          {sidebarMode === "block" && selectedBlock ? (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleToggle(selectedBlock.id, !selectedBlock.visible)}
                  className={btnSm}
                >
                  {selectedBlock.visible ? "Hide on storefront" : "Show on storefront"}
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleRemove(selectedBlock.id)}
                  className="text-sm text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                >
                  Remove from page
                </button>
              </div>
              <StorefrontBlockSettingsPanel
                block={selectedBlock}
                shopSettings={props.shopSettings}
                contentBlocks={props.contentBlocks}
                plans={props.plans}
                isContentCreator={props.isContentCreator}
                mediaAssets={props.mediaAssets}
                blockCodes={props.blockCodes}
                onBlockSettingsChange={handleBlockSettingsChange}
                onContentDeleted={() => {
                  backToList();
                  router.refresh();
                }}
              />
            </div>
          ) : null}
        </div>
      </aside>

      <div className="flex min-h-0 flex-col overflow-hidden bg-zinc-100 dark:bg-zinc-900/60">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">Preview</p>
            {theme.hasUnpublishedChanges ? (
              <span className="text-xs text-amber-700 dark:text-amber-400">
                Showing draft theme
              </span>
            ) : (
              <span className="text-xs text-zinc-500 dark:text-zinc-400">
                Matches published theme
              </span>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {theme.hasUnpublishedChanges ? (
              <button
                type="button"
                disabled={isPending}
                onClick={handlePublish}
                className={btnSm}
              >
                Publish
              </button>
            ) : null}
            <Link href="/" target="_blank" className={`${navLink} text-xs`}>
              Open live site ↗
            </Link>
          </div>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain bg-zinc-200/60 dark:bg-zinc-900">
          <div className="min-h-full w-full overflow-hidden bg-white dark:bg-zinc-950">
            <StorefrontBlocksView
              blocks={items}
              data={previewData}
              pageSegments={liquidRender.pageSegments}
              highlightedBlockId={highlightedBlockId}
              preview
              onSelectBlock={openBlock}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
