"use client";

import { useCallback, useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  addStorefrontBlock,
  removeStorefrontBlock,
  saveStorefrontLayoutOrder,
  toggleStorefrontBlockVisibility,
} from "@/app/actions/storefront-layout";
import { StorefrontBlocksView } from "@/components/storefront-blocks-view";
import type { StorefrontLayoutItem } from "@/lib/storefront-blocks";
import {
  layoutItemDescription,
  layoutItemLabel,
  STOREFRONT_BLOCK_LABELS,
} from "@/lib/storefront-blocks";
import type { StorefrontPreviewData } from "@/lib/storefront-preview-data";
import {
  badge,
  btn,
  btnSm,
  cardText,
  cardTitle,
  input,
  labelUpper,
  navLink,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type ContentOption = { id: string; title: string | null; kind: string };

function DragHandle() {
  return (
    <span
      className="cursor-grab text-zinc-400 active:cursor-grabbing dark:text-zinc-500"
      aria-hidden
    >
      ⠿
    </span>
  );
}

export function AdminStorefrontLayoutPage(props: {
  layout: StorefrontLayoutItem[];
  availableBuiltin: string[];
  availableContent: ContentOption[];
  previewData: StorefrontPreviewData;
}) {
  const router = useRouter();
  const [items, setItems] = useState(props.layout);
  const [hoveredBlockId, setHoveredBlockId] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [dropIndex, setDropIndex] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();
  const [selectedBuiltin, setSelectedBuiltin] = useState(props.availableBuiltin[0] ?? "");
  const [selectedContentId, setSelectedContentId] = useState(props.availableContent[0]?.id ?? "");

  useEffect(() => {
    setItems(props.layout);
  }, [props.layout]);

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
      setMessage("Block removed from page.");
      setError(null);
    });
  }

  function handleAddBuiltin() {
    if (!selectedBuiltin) return;
    startTransition(async () => {
      const result = await addStorefrontBlock(selectedBuiltin);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  function handleAddContent() {
    if (!selectedContentId) return;
    startTransition(async () => {
      const result = await addStorefrontBlock("content", selectedContentId);
      if (result.error) {
        setError(result.error);
        return;
      }
      router.refresh();
    });
  }

  return (
    <div className="grid h-full min-h-0 grid-cols-1 grid-rows-[minmax(0,45%)_minmax(0,1fr)] lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:grid-rows-1 xl:grid-cols-[minmax(0,26rem)_minmax(0,1fr)]">
      <aside className="min-h-0 overflow-y-auto overscroll-contain border-b border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950 lg:border-b-0 lg:border-r">
        <div className="border-b border-zinc-200 px-4 py-4 dark:border-zinc-800 sm:px-5">
          <Link href="/admin/storefront" className={`${navLink} -ml-2.5 inline-flex`}>
            ← Back to storefront
          </Link>
          <h1 className={`${pageTitle} mt-2`}>Page layout</h1>
          <p className={pageSubtitle}>
            Drag sections to reorder. The preview updates as you make changes.
          </p>
          {message ? (
            <p className="mt-2 text-sm text-green-700 dark:text-green-400">{message}</p>
          ) : null}
          {error ? (
            <p className="mt-2 text-sm text-red-600 dark:text-red-400">{error}</p>
          ) : null}
        </div>

        <div className="px-4 py-4 sm:px-5">
          <h2 className={cardTitle}>Sections</h2>
          <p className={cardText}>
            Hidden sections stay in your layout but won&apos;t show on the public page.
          </p>

          {items.length === 0 ? (
            <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">No blocks yet.</p>
          ) : (
            <ul className="mt-3 space-y-2">
              {items.map((item, index) => (
                <li
                  key={item.id}
                  draggable
                  onDragStart={() => handleDragStart(index)}
                  onDragOver={(e) => handleDragOver(e, index)}
                  onDrop={() => handleDrop(index)}
                  onDragEnd={() => {
                    setDragIndex(null);
                    setDropIndex(null);
                  }}
                  onMouseEnter={() => setHoveredBlockId(item.id)}
                  onMouseLeave={() => setHoveredBlockId(null)}
                  className={`flex flex-col gap-2 rounded-xl border bg-white p-2.5 transition sm:flex-row sm:items-center dark:bg-zinc-900 ${
                    dropIndex === index && dragIndex !== null && dragIndex !== index
                      ? "border-zinc-400 dark:border-zinc-500"
                      : hoveredBlockId === item.id
                        ? "border-zinc-400 dark:border-zinc-500"
                        : "border-zinc-200 dark:border-zinc-800"
                  } ${!item.visible ? "opacity-60" : ""}`}
                >
                  <div className="flex min-w-0 flex-1 items-start gap-2">
                    <DragHandle />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                          {layoutItemLabel(item)}
                        </p>
                        <span className={badge}>
                          {STOREFRONT_BLOCK_LABELS[item.blockType]}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {layoutItemDescription(item)}
                      </p>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 sm:flex-col sm:items-stretch">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleToggle(item.id, !item.visible)}
                      className={btnSm}
                    >
                      {item.visible ? "Hide" : "Show"}
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleRemove(item.id)}
                      className="text-xs text-red-600 hover:underline disabled:opacity-50 dark:text-red-400"
                    >
                      Remove
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {isPending ? (
            <p className="mt-3 text-xs text-zinc-500 dark:text-zinc-400">Saving…</p>
          ) : null}

          <div className="mt-6 border-t border-zinc-200 pt-4 dark:border-zinc-800">
            <h2 className={cardTitle}>Add section</h2>
            {props.availableBuiltin.length > 0 ? (
              <div className="mt-2 space-y-2">
                <label>
                  <span className={labelUpper}>Standard section</span>
                  <select
                    className={input}
                    value={selectedBuiltin}
                    onChange={(e) => setSelectedBuiltin(e.target.value)}
                  >
                    {props.availableBuiltin.map((type) => (
                      <option key={type} value={type}>
                        {STOREFRONT_BLOCK_LABELS[type as keyof typeof STOREFRONT_BLOCK_LABELS]}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={isPending || !selectedBuiltin}
                  onClick={handleAddBuiltin}
                  className={btn}
                >
                  Add section
                </button>
              </div>
            ) : (
              <p className="mt-2 text-sm text-zinc-500 dark:text-zinc-400">
                All standard sections are on your page.
              </p>
            )}

            {props.availableContent.length > 0 ? (
              <div className="mt-4 space-y-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
                <label>
                  <span className={labelUpper}>Custom content</span>
                  <select
                    className={input}
                    value={selectedContentId}
                    onChange={(e) => setSelectedContentId(e.target.value)}
                  >
                    {props.availableContent.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title || "Untitled block"}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  disabled={isPending || !selectedContentId}
                  onClick={handleAddContent}
                  className={btn}
                >
                  Add content block
                </button>
              </div>
            ) : null}
          </div>
        </div>
      </aside>

      <div className="flex min-h-0 flex-col overflow-hidden bg-zinc-100 dark:bg-zinc-900/60">
        <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-zinc-200 bg-white px-4 py-2.5 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">Storefront preview</p>
          <Link href="/" target="_blank" className={`${navLink} text-xs`}>
            Open live site ↗
          </Link>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain p-4 sm:p-6">
          <div className="mx-auto w-full max-w-3xl rounded-xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-950">
            <StorefrontBlocksView
              blocks={items}
              data={props.previewData}
              highlightedBlockId={hoveredBlockId}
              preview
              className="flex w-full flex-col gap-6 px-4 py-8 sm:px-6"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
