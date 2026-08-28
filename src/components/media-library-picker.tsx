"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  deleteMediaLibraryAsset,
  listMediaLibrary,
  uploadMediaLibraryAsset,
} from "@/app/actions/media";
import type { MediaAssetDto } from "@/lib/shop-media";
import {
  assetMatchesMediaValue,
  isShopMediaRef,
  mediaRefFromAsset,
  resolveMediaValue,
  toShopMediaRef,
} from "@/lib/shop-media";
import { remoteImageSrc } from "@/lib/remote-image";
import { btnSm, cardText, labelUpper } from "@/lib/ui-classes";

type MediaLibraryPickerProps = {
  label: string;
  value: string | null;
  onChange: (url: string | null) => void;
  initialAssets?: MediaAssetDto[];
  /** When set, uploads are saved under this filename and linked as shop-media:{name}. */
  preferredRef?: string;
};

export function MediaLibraryPicker(props: MediaLibraryPickerProps) {
  const { label, value, onChange, initialAssets = [], preferredRef } = props;
  const [open, setOpen] = useState(false);
  const [assets, setAssets] = useState(initialAssets);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setAssets(initialAssets);
  }, [initialAssets]);

  function refresh() {
    startTransition(async () => {
      const result = await listMediaLibrary();
      if (result.error) {
        setError(result.error);
        return;
      }
      setAssets(result.assets);
      setError(null);
    });
  }

  function handleUpload(fileList: FileList | null) {
    const file = fileList?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.set("file", file);
    if (preferredRef) {
      formData.set("preferredFilename", preferredRef);
    }
    startTransition(async () => {
      const result = await uploadMediaLibraryAsset(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (result.asset) {
        setAssets((prev) => [result.asset!, ...prev]);
        onChange(preferredRef ? toShopMediaRef(preferredRef) : mediaRefFromAsset(result.asset));
        setOpen(false);
        setError(null);
      }
      if (fileRef.current) fileRef.current.value = "";
    });
  }

  function handleDelete(assetId: string) {
    startTransition(async () => {
      const result = await deleteMediaLibraryAsset(assetId);
      if (result.error) {
        setError(result.error);
        return;
      }
      setAssets((prev) => prev.filter((a) => a.id !== assetId));
      const removed = assets.find((a) => a.id === assetId);
      if (removed && assetMatchesMediaValue(removed, value)) onChange(null);
      setError(null);
    });
  }

  const lookup = new Map(
    assets.flatMap((asset) => {
      const entries: Array<[string, string]> = [];
      if (asset.filename) entries.push([asset.filename.toLowerCase(), asset.url]);
      const base = asset.pathname.split("/").pop();
      if (base) entries.push([base.toLowerCase(), asset.url]);
      return entries;
    }),
  );
  const resolved = resolveMediaValue(value, lookup);
  const preview = remoteImageSrc(resolved) ?? resolved;

  return (
    <div className="space-y-2">
      <span className={labelUpper}>{label}</span>
      {preview ? (
        <div className="overflow-hidden rounded-xl border border-zinc-200 dark:border-zinc-800">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={preview} alt="" className="h-28 w-full object-cover" />
        </div>
      ) : (
        <p className={cardText}>
          No image selected.
          {preferredRef ? (
            <>
              {" "}
              Upload <span className="font-medium">{preferredRef}</span> to match{" "}
              <code className="text-xs">{toShopMediaRef(preferredRef)}</code>.
            </>
          ) : null}
        </p>
      )}
      {value && isShopMediaRef(value) ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Media ref: <code className="text-xs">{value}</code>
        </p>
      ) : null}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          className={btnSm}
          onClick={() => {
            setOpen((v) => !v);
            if (!open) refresh();
          }}
        >
          {open ? "Close library" : "Choose from library"}
        </button>
        <button
          type="button"
          className={btnSm}
          disabled={pending}
          onClick={() => fileRef.current?.click()}
        >
          {pending ? "Uploading…" : "Upload image"}
        </button>
        {value ? (
          <button type="button" className={btnSm} onClick={() => onChange(null)}>
            Remove
          </button>
        ) : null}
      </div>
      <input
        ref={fileRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        className="hidden"
        onChange={(e) => handleUpload(e.target.files)}
      />
      {error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{error}</p>
      ) : null}
      {open ? (
        <div className="max-h-56 space-y-2 overflow-y-auto rounded-xl border border-zinc-200 p-2 dark:border-zinc-800">
          {assets.length === 0 ? (
            <p className={cardText}>No uploads yet. Upload an image to get started.</p>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {assets.map((asset) => {
                const src = remoteImageSrc(asset.url) ?? asset.url;
                const selected = assetMatchesMediaValue(asset, value);
                return (
                  <div key={asset.id} className="relative">
                    <button
                      type="button"
                      onClick={() => {
                        onChange(mediaRefFromAsset(asset));
                        setOpen(false);
                      }}
                      className={`block w-full overflow-hidden rounded-lg border ${
                        selected
                          ? "border-zinc-900 ring-2 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                          : "border-zinc-200 dark:border-zinc-800"
                      }`}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={src} alt="" className="h-16 w-full object-cover" />
                    </button>
                    <button
                      type="button"
                      disabled={pending}
                      onClick={() => handleDelete(asset.id)}
                      className="absolute right-1 top-1 rounded bg-black/60 px-1.5 py-0.5 text-[10px] text-white"
                    >
                      Del
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      ) : null}
    </div>
  );
}
