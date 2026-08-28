"use client";

import { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  createCustomBlockCode,
  deleteCustomBlockCode,
  previewBlockCodeFile,
  saveBlockCodeFile,
  type BlockCodeFormState,
} from "@/app/actions/block-code";
import type { BlockCodeDto, BlockCodeFileKind } from "@/lib/storefront-block-code";
import {
  blockCodeFileName,
  blockCodeFilePath,
  buildBlockCodeFileTree,
  listBlockCodeFiles,
} from "@/lib/storefront-block-code";
import { THEME_SHARED_CSS_HANDLE } from "@/lib/storefront-theme-styles";
import { btn, btnSm, cardText, input, labelUpper } from "@/lib/ui-classes";

export function StorefrontCodeEditor(props: {
  codes: BlockCodeDto[];
  sharedCssSource: string;
  shopThemeId: string;
}) {
  const router = useRouter();
  const files = useMemo(() => listBlockCodeFiles(props.codes), [props.codes]);
  const tree = useMemo(() => buildBlockCodeFileTree(files), [files]);
  const [selectedPath, setSelectedPath] = useState(
    files.find((f) => f.path === "styles/theme.css")?.path ?? files[0]?.path ?? "styles/theme.css",
  );
  const [creating, setCreating] = useState(false);
  const [collapsedDirs, setCollapsedDirs] = useState<Set<string>>(() => new Set());

  const selected = files.find((f) => f.path === selectedPath) ?? files[0] ?? null;
  const code = selected
    ? props.codes.find((c) => c.handle === selected.handle) ?? null
    : null;

  useEffect(() => {
    if (selected && !files.some((f) => f.path === selectedPath) && files[0]) {
      setSelectedPath(files[0].path);
    }
  }, [files, selected, selectedPath]);

  return (
    <div className="flex h-full min-h-0 flex-col">
      <p className={`${cardText} shrink-0 px-1 pb-3`}>
        Edit theme files under <code className="text-xs">sections/</code>,{" "}
        <code className="text-xs">schemas/</code>, and <code className="text-xs">styles/</code>.
        Use <code className="text-xs">{"{{ section.settings.* }}"}</code> in Liquid and{" "}
        <code className="text-xs">{"{{ stylesheets }}"}</code> in layout.liquid.
      </p>

      <div className="grid min-h-0 flex-1 grid-cols-1 gap-3 lg:grid-cols-[15rem_minmax(0,1fr)]">
        <div className="min-h-0 overflow-y-auto rounded-xl border border-zinc-200 dark:border-zinc-800">
          <div className="border-b border-zinc-200 px-3 py-2 dark:border-zinc-800">
            <p className="text-xs font-medium uppercase tracking-wide text-zinc-500">Theme files</p>
          </div>
          <BlockCodeFileTree
            tree={tree}
            selectedPath={selectedPath}
            collapsedDirs={collapsedDirs}
            onToggleDir={(dir) =>
              setCollapsedDirs((prev) => {
                const next = new Set(prev);
                if (next.has(dir)) next.delete(dir);
                else next.add(dir);
                return next;
              })
            }
            onSelectFile={(path) => {
              setCreating(false);
              setSelectedPath(path);
            }}
          />
          <div className="border-t border-zinc-200 p-2 dark:border-zinc-800">
            <button
              type="button"
              className={btnSm}
              onClick={() => setCreating(true)}
            >
              + New block
            </button>
          </div>
        </div>

        <div className="min-h-0 overflow-y-auto">
          {creating ? (
            <CreateBlockForm
              shopThemeId={props.shopThemeId}
              onDone={() => {
                setCreating(false);
                router.refresh();
              }}
              onCancel={() => setCreating(false)}
            />
          ) : selected?.shared && selected.kind === "css" ? (
            <SharedCssEditor
              key="shared-css"
              shopThemeId={props.shopThemeId}
              source={props.sharedCssSource}
            />
          ) : code && selected ? (
            <FileEditor
              key={`${code.id}-${selected.kind}`}
              shopThemeId={props.shopThemeId}
              code={code}
              kind={selected.kind}
              onDeleted={() => {
                setSelectedPath(files.find((f) => f.handle !== code.handle)?.path ?? "");
                router.refresh();
              }}
            />
          ) : (
            <p className={cardText}>No block files yet.</p>
          )}
        </div>
      </div>
    </div>
  );
}

function BlockCodeFileTree(props: {
  tree: ReturnType<typeof buildBlockCodeFileTree>;
  selectedPath: string;
  collapsedDirs: Set<string>;
  onToggleDir: (dir: string) => void;
  onSelectFile: (path: string) => void;
}) {
  return (
    <ul className="p-1">
      {props.tree.map((dir) => {
        const collapsed = props.collapsedDirs.has(dir.name);
        return (
          <li key={dir.name} className="mb-1">
            <button
              type="button"
              onClick={() => props.onToggleDir(dir.name)}
              className="flex w-full items-center gap-1 rounded-lg px-2 py-1.5 text-left text-xs font-medium text-zinc-600 transition hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
            >
              <span aria-hidden className="w-3 shrink-0 text-[10px]">
                {collapsed ? "▸" : "▾"}
              </span>
              <span className="font-mono">{dir.name}/</span>
            </button>
            {collapsed ? null : (
              <ul className="ml-3 border-l border-zinc-200 pl-1 dark:border-zinc-800">
                {dir.files.map((file) => {
                  const active = file.path === props.selectedPath;
                  return (
                    <li key={file.path}>
                      <button
                        type="button"
                        title={file.path}
                        onClick={() => props.onSelectFile(file.path)}
                        className={`w-full rounded-lg px-2 py-1.5 text-left font-mono text-xs transition ${
                          active
                            ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                            : "text-zinc-700 hover:bg-zinc-100 dark:text-zinc-300 dark:hover:bg-zinc-900"
                        }`}
                      >
                        {blockCodeFileName(file.path)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function CreateBlockForm(props: {
  shopThemeId: string;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [state, action, pending] = useActionState(
    createCustomBlockCode,
    {} as BlockCodeFormState,
  );

  useEffect(() => {
    if (state.ok) props.onDone();
  }, [state.ok, props]);

  return (
    <form action={action} className="space-y-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <input type="hidden" name="shopThemeId" value={props.shopThemeId} />
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">New Liquid block</p>
      <label>
        <span className={labelUpper}>Title</span>
        <input name="title" className={input} required placeholder="Promo banner" />
      </label>
      <label>
        <span className={labelUpper}>Handle (filename)</span>
        <input
          name="handle"
          className={input}
          required
          placeholder="promo-banner"
          pattern="[a-z0-9-]+"
        />
        <span className="mt-1 block text-xs text-zinc-500">
          Creates sections/handle.liquid, schemas/handle.schema, and styles/handle.css
        </span>
      </label>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <div className="flex gap-2">
        <button type="submit" disabled={pending} className={btn}>
          {pending ? "Creating…" : "Create"}
        </button>
        <button type="button" onClick={props.onCancel} className={btnSm}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function SharedCssEditor(props: { shopThemeId: string; source: string }) {
  const router = useRouter();
  const [source, setSource] = useState(props.source);
  const [state, action, pending] = useActionState(
    saveBlockCodeFile.bind(null, THEME_SHARED_CSS_HANDLE, "css"),
    {} as BlockCodeFormState,
  );

  useEffect(() => {
    setSource(props.source);
  }, [props.source]);

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="shopThemeId" value={props.shopThemeId} />
      <div>
        <p className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-50">
          styles/theme.css
        </p>
        <p className="text-xs text-zinc-500">Shared styles loaded on every page.</p>
      </div>
      <textarea
        name="source"
        value={source}
        onChange={(e) => setSource(e.target.value)}
        className="min-h-[24rem] w-full rounded-xl border border-zinc-200 bg-zinc-950 p-3 font-mono text-xs text-zinc-100 dark:border-zinc-800"
        spellCheck={false}
      />
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-green-700">Saved.</p> : null}
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : "Save stylesheet"}
      </button>
    </form>
  );
}

function FileEditor(props: {
  shopThemeId: string;
  code: BlockCodeDto;
  kind: BlockCodeFileKind;
  onDeleted: () => void;
}) {
  const router = useRouter();
  const path = blockCodeFilePath(props.code.handle, props.kind);
  const initial =
    props.kind === "liquid"
      ? props.code.liquidSource
      : props.kind === "schema"
        ? props.code.schemaSource
        : props.code.cssSource;
  const [source, setSource] = useState(initial);
  const [previewHtml, setPreviewHtml] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState<string | null>(null);
  const [previewPending, startPreview] = useTransition();
  const [deletePending, startDelete] = useTransition();

  const [state, action, pending] = useActionState(
    saveBlockCodeFile.bind(null, props.code.handle, props.kind),
    {} as BlockCodeFormState,
  );

  useEffect(() => {
    if (state.ok) router.refresh();
  }, [state.ok, router]);

  function runPreview() {
    if (props.kind === "css") return;
    startPreview(async () => {
      const liquid =
        props.kind === "liquid" ? source : props.code.liquidSource;
      const schema =
        props.kind === "schema" ? source : props.code.schemaSource;
      const result = await previewBlockCodeFile(
        props.code.handle,
        liquid,
        schema,
        props.shopThemeId,
      );
      setPreviewHtml(result.html ?? null);
      setPreviewError(result.error ?? null);
    });
  }

  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="shopThemeId" value={props.shopThemeId} />
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="font-mono text-sm font-medium text-zinc-900 dark:text-zinc-50">
            {path}
          </p>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            {props.code.title}
            {props.code.system ? " · system" : " · custom"}
            {props.kind === "schema" && props.code.schemaError
              ? ` · ${props.code.schemaError}`
              : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {props.kind === "liquid" ? (
            <button
              type="button"
              disabled={previewPending}
              onClick={runPreview}
              className={btnSm}
            >
              {previewPending ? "Previewing…" : "Preview"}
            </button>
          ) : null}
          {!props.code.system ? (
            <button
              type="button"
              disabled={deletePending}
              onClick={() =>
                startDelete(async () => {
                  await deleteCustomBlockCode(props.code.handle, props.shopThemeId);
                  props.onDeleted();
                })
              }
              className="text-xs text-red-600 underline dark:text-red-400"
            >
              Delete block
            </button>
          ) : null}
        </div>
      </div>

      <textarea
        name="source"
        value={source}
        onChange={(e) => setSource(e.target.value)}
        rows={18}
        spellCheck={false}
        className={`${input} font-mono text-xs leading-relaxed`}
      />

      {previewError ? (
        <p className="text-sm text-red-600 dark:text-red-400">{previewError}</p>
      ) : null}
      {previewHtml ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
          <p className="border-b border-zinc-200 px-3 py-2 text-xs font-medium uppercase tracking-wide text-zinc-500 dark:border-zinc-800">
            Preview
          </p>
          <div
            className="sf-theme-root bg-white p-4 dark:bg-zinc-950"
            dangerouslySetInnerHTML={{ __html: previewHtml }}
          />
        </div>
      ) : null}

      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state.ok ? (
        <p className="text-sm text-green-700 dark:text-green-400">Saved.</p>
      ) : null}

      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : `Save ${path}`}
      </button>
    </form>
  );
}
