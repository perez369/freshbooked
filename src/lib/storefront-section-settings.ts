/** Per-section design settings (stored in ShopStorefrontBlock.settings.design). */

import type { CSSProperties } from "react";

export type SectionBackground = "default" | "surface" | "primary" | "custom" | "image";
export type SectionPadding = "none" | "sm" | "md" | "lg" | "xl";
export type SectionAlign = "left" | "center" | "right";
export type SectionWidth = "default" | "narrow" | "full";
export type HeroLayout = "stacked" | "overlay" | "split";
export type HeroHeight = "auto" | "medium" | "tall" | "fullscreen";

export type SectionDesignSettings = {
  background: SectionBackground;
  backgroundColor: string;
  backgroundImageUrl: string | null;
  textColor: string;
  textAlign: SectionAlign;
  padding: SectionPadding;
  width: SectionWidth;
  border: boolean;
  heroLayout: HeroLayout;
  heroHeight: HeroHeight;
  overlayOpacity: number;
  heroImageUrl: string | null;
};

export const DEFAULT_SECTION_DESIGN: SectionDesignSettings = {
  background: "default",
  backgroundColor: "",
  backgroundImageUrl: null,
  textColor: "",
  textAlign: "left",
  padding: "md",
  width: "default",
  border: false,
  heroLayout: "stacked",
  heroHeight: "auto",
  overlayOpacity: 45,
  heroImageUrl: null,
};

const PADDING: Record<SectionPadding, string> = {
  none: "0",
  sm: "1rem",
  md: "1.5rem",
  lg: "2.5rem",
  xl: "4rem",
};

const HERO_MIN_HEIGHT: Record<HeroHeight, string> = {
  auto: "auto",
  medium: "20rem",
  tall: "28rem",
  fullscreen: "min(100vh, 48rem)",
};

function pickEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function asNullableUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

export function parseSectionDesign(raw: unknown): SectionDesignSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_SECTION_DESIGN };
  const o = raw as Record<string, unknown>;
  const overlay =
    typeof o.overlayOpacity === "number"
      ? o.overlayOpacity
      : typeof o.overlayOpacity === "string"
        ? Number(o.overlayOpacity)
        : DEFAULT_SECTION_DESIGN.overlayOpacity;

  return {
    background: pickEnum(
      o.background,
      ["default", "surface", "primary", "custom", "image"],
      "default",
    ),
    backgroundColor: typeof o.backgroundColor === "string" ? o.backgroundColor.trim() : "",
    backgroundImageUrl: asNullableUrl(o.backgroundImageUrl),
    textColor: typeof o.textColor === "string" ? o.textColor.trim() : "",
    textAlign: pickEnum(o.textAlign, ["left", "center", "right"], "left"),
    padding: pickEnum(o.padding, ["none", "sm", "md", "lg", "xl"], "md"),
    width: pickEnum(o.width, ["default", "narrow", "full"], "default"),
    border: o.border === true,
    heroLayout: pickEnum(o.heroLayout, ["stacked", "overlay", "split"], "stacked"),
    heroHeight: pickEnum(o.heroHeight, ["auto", "medium", "tall", "fullscreen"], "auto"),
    overlayOpacity: Number.isFinite(overlay)
      ? Math.min(90, Math.max(0, Math.round(overlay)))
      : 45,
    heroImageUrl: asNullableUrl(o.heroImageUrl),
  };
}

export function sectionDesignFromBlockSettings(
  settings: Record<string, unknown> | null | undefined,
): SectionDesignSettings {
  if (!settings || typeof settings !== "object") return { ...DEFAULT_SECTION_DESIGN };
  const design = "design" in settings ? settings.design : settings;
  return parseSectionDesign(design);
}

export function mergeBlockSettingsDesign(
  settings: Record<string, unknown> | null | undefined,
  design: SectionDesignSettings,
): Record<string, unknown> {
  const base =
    settings && typeof settings === "object" ? { ...settings } : {};
  return { ...base, design };
}

export type SectionDesignCss = {
  className: string;
  style: CSSProperties;
  innerClassName: string;
};

export function sectionDesignStyles(
  design: SectionDesignSettings,
  options?: { isHero?: boolean },
): SectionDesignCss {
  const style: Record<string, string> = {
    padding: PADDING[design.padding],
    textAlign: design.textAlign,
  };

  if (design.textColor) style.color = design.textColor;

  switch (design.background) {
    case "surface":
      style.backgroundColor = "var(--sf-surface)";
      break;
    case "primary":
      style.backgroundColor = "var(--sf-primary)";
      style.color = design.textColor || "var(--sf-primary-text)";
      break;
    case "custom":
      if (design.backgroundColor) style.backgroundColor = design.backgroundColor;
      break;
    case "image":
      if (design.backgroundImageUrl) {
        style.backgroundImage = `url(${design.backgroundImageUrl})`;
        style.backgroundSize = "cover";
        style.backgroundPosition = "center";
      }
      break;
    default:
      break;
  }

  if (design.border) {
    style.border = "1px solid var(--sf-border)";
  }

  if (options?.isHero && design.heroHeight !== "auto") {
    style.minHeight = HERO_MIN_HEIGHT[design.heroHeight];
  }

  const widthClass =
    design.width === "narrow"
      ? "mx-auto w-full max-w-2xl"
      : design.width === "full"
        ? "w-full"
        : "w-full";

  return {
    className: "sf-section overflow-hidden",
    style: style as CSSProperties,
    innerClassName: widthClass,
  };
}

export const SECTION_BACKGROUND_OPTIONS = [
  { value: "default", label: "Page background" },
  { value: "surface", label: "Surface / card" },
  { value: "primary", label: "Brand primary" },
  { value: "custom", label: "Custom color" },
  { value: "image", label: "Background image" },
] as const;

export const SECTION_PADDING_OPTIONS = [
  { value: "none", label: "None" },
  { value: "sm", label: "Small" },
  { value: "md", label: "Medium" },
  { value: "lg", label: "Large" },
  { value: "xl", label: "Extra large" },
] as const;

export const SECTION_ALIGN_OPTIONS = [
  { value: "left", label: "Left" },
  { value: "center", label: "Center" },
  { value: "right", label: "Right" },
] as const;

export const HERO_LAYOUT_OPTIONS = [
  { value: "stacked", label: "Image above text" },
  { value: "overlay", label: "Text over image" },
  { value: "split", label: "Side by side" },
] as const;

export const HERO_HEIGHT_OPTIONS = [
  { value: "auto", label: "Auto" },
  { value: "medium", label: "Medium" },
  { value: "tall", label: "Tall" },
  { value: "fullscreen", label: "Full screen" },
] as const;
