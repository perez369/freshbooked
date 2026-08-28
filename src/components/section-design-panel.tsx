"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateStorefrontBlockSettings } from "@/app/actions/storefront-layout";
import { MediaLibraryPicker } from "@/components/media-library-picker";
import {
  ColorField,
  RadioCards,
  SelectField,
  ToggleField,
} from "@/components/theme-form-fields";
import type { MediaAssetDto } from "@/lib/shop-media";
import type { StorefrontBlockType } from "@/lib/storefront-blocks";
import {
  DEFAULT_SECTION_DESIGN,
  HERO_HEIGHT_OPTIONS,
  HERO_LAYOUT_OPTIONS,
  mergeBlockSettingsDesign,
  SECTION_ALIGN_OPTIONS,
  SECTION_BACKGROUND_OPTIONS,
  SECTION_PADDING_OPTIONS,
  sectionDesignFromBlockSettings,
  type SectionDesignSettings,
} from "@/lib/storefront-section-settings";
import { btnSm, cardTitle, labelUpper } from "@/lib/ui-classes";

export function SectionDesignPanel(props: {
  blockId: string;
  blockType: StorefrontBlockType;
  settings: Record<string, unknown> | null;
  mediaAssets: MediaAssetDto[];
  onChange: (settings: Record<string, unknown>) => void;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const design = sectionDesignFromBlockSettings(props.settings);
  const isHero = props.blockType === "hero";

  function patch(patch: Partial<SectionDesignSettings>) {
    const next = { ...design, ...patch };
    const merged = mergeBlockSettingsDesign(props.settings, next);
    props.onChange(merged);
    startTransition(async () => {
      await updateStorefrontBlockSettings(props.blockId, merged);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4 border-t border-zinc-200 pt-4 dark:border-zinc-800">
      <div>
        <h3 className={cardTitle}>Section design</h3>
        <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
          Background, spacing, and layout for this section only.
        </p>
      </div>

      <SelectField
        label="Background"
        value={design.background}
        options={SECTION_BACKGROUND_OPTIONS}
        onChange={(background) => patch({ background })}
      />

      {design.background === "custom" ? (
        <ColorField
          label="Background color"
          value={design.backgroundColor}
          fallback="#f4f4f5"
          onChange={(backgroundColor) => patch({ backgroundColor })}
        />
      ) : null}

      {design.background === "image" ? (
        <MediaLibraryPicker
          label="Background image"
          value={design.backgroundImageUrl}
          initialAssets={props.mediaAssets}
          onChange={(backgroundImageUrl) => patch({ backgroundImageUrl })}
        />
      ) : null}

      <SelectField
        label="Padding"
        value={design.padding}
        options={SECTION_PADDING_OPTIONS}
        onChange={(padding) => patch({ padding })}
      />

      <SelectField
        label="Content alignment"
        value={design.textAlign}
        options={SECTION_ALIGN_OPTIONS}
        onChange={(textAlign) => patch({ textAlign })}
      />

      <ColorField
        label="Text color override"
        value={design.textColor}
        fallback=""
        onChange={(textColor) => patch({ textColor })}
      />

      <ToggleField
        label="Show border"
        checked={design.border}
        onChange={(border) => patch({ border })}
      />

      {isHero ? (
        <>
          <MediaLibraryPicker
            label="Hero image"
            value={design.heroImageUrl}
            initialAssets={props.mediaAssets}
            onChange={(heroImageUrl) => patch({ heroImageUrl })}
          />
          <RadioCards
            label="Hero layout"
            value={design.heroLayout}
            options={HERO_LAYOUT_OPTIONS}
            onChange={(heroLayout) => patch({ heroLayout })}
          />
          <SelectField
            label="Hero height"
            value={design.heroHeight}
            options={HERO_HEIGHT_OPTIONS}
            onChange={(heroHeight) => patch({ heroHeight })}
          />
          {design.heroLayout === "overlay" ? (
            <label className="block">
              <span className={labelUpper}>Image overlay ({design.overlayOpacity}%)</span>
              <input
                type="range"
                min={0}
                max={90}
                value={design.overlayOpacity}
                onChange={(e) => patch({ overlayOpacity: Number(e.target.value) })}
                className="mt-2 w-full"
              />
            </label>
          ) : null}
        </>
      ) : null}

      <button
        type="button"
        disabled={pending}
        className={btnSm}
        onClick={() => patch({ ...DEFAULT_SECTION_DESIGN })}
      >
        Reset section design
      </button>
      {pending ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Saving section…</p>
      ) : null}
    </div>
  );
}
