"use client";

import { useEffect, useState, useTransition } from "react";
import { searchServicePhotos } from "@/app/actions/pexels";
import type { PexelsPhotoResult } from "@/lib/pexels";
import { input, labelUpper } from "@/lib/ui-classes";

function isHttpUrl(value: string) {
  return value.trim().toLowerCase().startsWith("http");
}

type ServiceImagePickerProps = {
  name?: string;
  defaultValue?: string;
  pexelsEnabled: boolean;
};

export function ServiceImagePicker(props: ServiceImagePickerProps) {
  const { name = "imageUrl", defaultValue = "", pexelsEnabled } = props;
  const [text, setText] = useState(defaultValue);
  const [imageUrl, setImageUrl] = useState(defaultValue);
  const [photos, setPhotos] = useState<PexelsPhotoResult[]>([]);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const urlMode = isHttpUrl(text);
  const showSearch = pexelsEnabled && !urlMode && text.trim().length >= 2;

  useEffect(() => {
    if (!showSearch) {
      setPhotos([]);
      setSearchError(null);
      return;
    }

    const term = text.trim();
    const timer = window.setTimeout(() => {
      startTransition(async () => {
        const result = await searchServicePhotos(term);
        setPhotos(result.photos);
        setSearchError(result.error ?? null);
      });
    }, 350);

    return () => window.clearTimeout(timer);
  }, [text, showSearch]);

  function handleChange(value: string) {
    setText(value);
    if (isHttpUrl(value)) {
      setImageUrl(value.trim());
      setPhotos([]);
      setSearchError(null);
    } else {
      setImageUrl("");
    }
  }

  function selectPhoto(photo: PexelsPhotoResult) {
    setText(photo.imageUrl);
    setImageUrl(photo.imageUrl);
    setPhotos([]);
    setSearchError(null);
  }

  return (
    <div className="space-y-2">
      <label className="block">
        <span className={labelUpper}>Service image (grid layout)</span>
        <input
          type="text"
          value={text}
          onChange={(e) => handleChange(e.target.value)}
          className={input}
          placeholder="Search photos or paste an image URL"
        />
      </label>

      <input type="hidden" name={name} value={imageUrl} />

      {!pexelsEnabled && !urlMode && text.trim() ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">
          Paste a URL starting with http, or add PEXELS_API_KEY to search stock photos.
        </p>
      ) : null}

      {searchError ? (
        <p className="text-sm text-red-600 dark:text-red-400">{searchError}</p>
      ) : null}

      {showSearch && pending && photos.length === 0 ? (
        <p className="text-sm text-zinc-500 dark:text-zinc-400">Searching…</p>
      ) : null}

      {showSearch && photos.length > 0 ? (
        <>
          <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
            {photos.map((photo) => (
              <li key={photo.id}>
                <button
                  type="button"
                  onClick={() => selectPhoto(photo)}
                  className="group relative block w-full overflow-hidden rounded-lg border border-zinc-200 focus:outline-none focus:ring-2 focus:ring-zinc-900 dark:border-zinc-700 dark:focus:ring-zinc-100"
                  title={`Photo by ${photo.photographer} on Pexels`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={photo.imageUrl}
                    alt={photo.alt}
                    className="aspect-[4/3] w-full object-cover transition group-hover:opacity-90"
                  />
                </button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-zinc-500 dark:text-zinc-400">
            Photos provided by{" "}
            <a
              href="https://www.pexels.com"
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              Pexels
            </a>
          </p>
        </>
      ) : null}
    </div>
  );
}
