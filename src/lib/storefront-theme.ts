export const STOREFRONT_ACCENT_COLORS = [
  { value: "", label: "Match primary" },
  { value: "#18181b", label: "Black" },
  { value: "#3b82f6", label: "Blue" },
  { value: "#10b981", label: "Green" },
  { value: "#f59e0b", label: "Amber" },
  { value: "#ef4444", label: "Red" },
  { value: "#8b5cf6", label: "Purple" },
  { value: "#ec4899", label: "Pink" },
] as const;

export const CLASSIC_THEME_SLUG = "classic";

/** How a theme declares a loadable typeface (theme.json → settings.fonts). */
export type ThemeFontProvider = "google" | "custom" | "system";

export type ThemeFontDefinition = {
  id: string;
  label: string;
  /** Primary CSS font-family value, e.g. "DM Sans". */
  family: string;
  fallback?: string;
  provider: ThemeFontProvider;
  /** Google Fonts CSS2 family param, e.g. DM+Sans:wght@400;500;600;700 */
  googleFamily?: string | null;
  /** HTTPS stylesheet URL for custom / self-hosted fonts. */
  cssUrl?: string | null;
};

const SYSTEM_FONT_FALLBACK: ThemeFontDefinition = {
  id: "_system",
  label: "System",
  family: "ui-sans-serif",
  fallback: "system-ui, sans-serif",
  provider: "system",
};

export type ThemeFontId = string;

export type PageWidth = "narrow" | "default" | "wide" | "full";
export type SectionSpacing = "compact" | "default" | "relaxed" | "airy";
export type CornerRadius = "sharp" | "soft" | "rounded" | "pill";
export type ButtonStyle = "solid" | "outline" | "soft";
export type HeaderStyle = "minimal" | "branded" | "centered";

export type ThemeColors = {
  background: string;
  surface: string;
  text: string;
  textMuted: string;
  border: string;
  primary: string;
  primaryText: string;
  /** Legacy alias kept in sync with primary when using presets. */
  accentColor: string;
};

export type ThemeSettings = {
  logoUrl: string | null;
  faviconUrl: string | null;
  heroImageUrl: string | null;
  colors: ThemeColors;
  /** Typefaces declared by this theme install (editable in theme.json / import). */
  fonts: ThemeFontDefinition[];
  headingFont: ThemeFontId;
  bodyFont: ThemeFontId;
  headingWeight: "medium" | "semibold" | "bold";
  baseFontSize: "sm" | "md" | "lg";
  pageWidth: PageWidth;
  sectionSpacing: SectionSpacing;
  cornerRadius: CornerRadius;
  buttonStyle: ButtonStyle;
  headerStyle: HeaderStyle;
  stickyHeader: boolean;
  showShopName: boolean;
  showHeaderMenu: boolean;
  showFooterMenu: boolean;
  headerMenuHandle: string;
  footerMenuHandle: string;
  /** Merchant settings for layout.liquid (from layout.schema). */
  layoutSettings: Record<string, string | number | boolean | null>;
  useLiquidHeader: boolean;
  headerLiquidHandle: string | null;
  useLiquidFooter: boolean;
  footerLiquidHandle: string | null;
  customCss: string;
};

export const DEFAULT_THEME_COLORS: ThemeColors = {
  background: "#ffffff",
  surface: "#fafafa",
  text: "#18181b",
  textMuted: "#71717a",
  border: "#e4e4e7",
  primary: "#18181b",
  primaryText: "#ffffff",
  accentColor: "",
};

export const DEFAULT_THEME_SETTINGS: ThemeSettings = {
  logoUrl: null,
  faviconUrl: null,
  heroImageUrl: null,
  colors: { ...DEFAULT_THEME_COLORS },
  fonts: [],
  headingFont: "",
  bodyFont: "",
  headingWeight: "semibold",
  baseFontSize: "md",
  pageWidth: "default",
  sectionSpacing: "default",
  cornerRadius: "rounded",
  buttonStyle: "solid",
  headerStyle: "minimal",
  stickyHeader: false,
  showShopName: true,
  showHeaderMenu: true,
  showFooterMenu: true,
  headerMenuHandle: "main-menu",
  footerMenuHandle: "footer",
  layoutSettings: {},
  useLiquidHeader: false,
  headerLiquidHandle: null,
  useLiquidFooter: false,
  footerLiquidHandle: null,
  customCss: "",
};

const PAGE_WIDTHS: Record<PageWidth, string> = {
  narrow: "42rem",
  default: "72rem",
  wide: "80rem",
  full: "100%",
};

const SECTION_GAPS: Record<SectionSpacing, string> = {
  compact: "1rem",
  default: "1.5rem",
  relaxed: "2.5rem",
  airy: "4rem",
};

const CORNER_RADII: Record<CornerRadius, string> = {
  sharp: "0px",
  soft: "0.5rem",
  rounded: "1rem",
  pill: "9999px",
};

const BASE_FONT_SIZES: Record<ThemeSettings["baseFontSize"], string> = {
  sm: "0.9375rem",
  md: "1rem",
  lg: "1.0625rem",
};

const HEADING_WEIGHTS: Record<ThemeSettings["headingWeight"], string> = {
  medium: "500",
  semibold: "600",
  bold: "700",
};

function sanitizeFontId(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const id = value.trim().toLowerCase().replace(/[^a-z0-9-]/g, "");
  return id.length > 0 && id.length <= 40 ? id : null;
}

function sanitizeFontFamily(value: unknown): string {
  if (typeof value !== "string") return "sans-serif";
  return value.trim().replace(/[<>"\\]/g, "").slice(0, 120) || "sans-serif";
}

function sanitizeFontCssUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (!trimmed.startsWith("https://") || trimmed.includes("<")) return null;
  try {
    const url = new URL(trimmed);
    if (url.protocol !== "https:") return null;
    return url.toString().slice(0, 500);
  } catch {
    return null;
  }
}

function sanitizeGoogleFamily(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, 200);
  if (!trimmed || /[<>"\\]/.test(trimmed)) return null;
  return trimmed;
}

function parseFontProvider(value: unknown): ThemeFontProvider {
  if (value === "google" || value === "custom" || value === "system") return value;
  return "system";
}

export function parseThemeFontDefinition(raw: unknown): ThemeFontDefinition | null {
  if (!raw || typeof raw !== "object") return null;
  const obj = raw as Record<string, unknown>;
  const id = sanitizeFontId(obj.id);
  if (!id) return null;

  const label =
    typeof obj.label === "string" && obj.label.trim()
      ? obj.label.trim().slice(0, 80)
      : id;
  const family = sanitizeFontFamily(obj.family);
  const fallback =
    typeof obj.fallback === "string" && obj.fallback.trim()
      ? sanitizeFontFamily(obj.fallback)
      : undefined;
  const provider = parseFontProvider(obj.provider);

  return {
    id,
    label,
    family,
    fallback,
    provider,
    googleFamily:
      provider === "google" ? sanitizeGoogleFamily(obj.googleFamily) : null,
    cssUrl: provider === "custom" ? sanitizeFontCssUrl(obj.cssUrl) : null,
  };
}

export function parseThemeFonts(raw: unknown): ThemeFontDefinition[] {
  if (!Array.isArray(raw)) return [];

  const fonts: ThemeFontDefinition[] = [];
  const seen = new Set<string>();
  for (const entry of raw.slice(0, 20)) {
    const parsed = parseThemeFontDefinition(entry);
    if (!parsed || seen.has(parsed.id)) continue;
    seen.add(parsed.id);
    fonts.push(parsed);
  }

  return fonts;
}

function pickFontId(
  value: unknown,
  fonts: ThemeFontDefinition[],
  fallback: string,
): string {
  const id = sanitizeFontId(value);
  if (id && fonts.some((font) => font.id === id)) return id;
  if (fallback && fonts.some((font) => font.id === fallback)) return fallback;
  return fonts[0]?.id ?? "";
}

function asNullableUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed || null;
}

function asHexColor(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  const v = value.trim();
  if (/^#[0-9a-fA-F]{3,8}$/.test(v)) return v;
  return fallback;
}

function pickEnum<T extends string>(
  value: unknown,
  allowed: readonly T[],
  fallback: T,
): T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value)
    ? (value as T)
    : fallback;
}

function parseColors(raw: unknown, legacyAccent: string): ThemeColors {
  const base = { ...DEFAULT_THEME_COLORS };
  if (raw && typeof raw === "object") {
    const c = raw as Record<string, unknown>;
    return {
      background: asHexColor(c.background, base.background),
      surface: asHexColor(c.surface, base.surface),
      text: asHexColor(c.text, base.text),
      textMuted: asHexColor(c.textMuted, base.textMuted),
      border: asHexColor(c.border, base.border),
      primary: asHexColor(c.primary, base.primary),
      primaryText: asHexColor(c.primaryText, base.primaryText),
      accentColor:
        typeof c.accentColor === "string"
          ? c.accentColor.trim()
          : legacyAccent,
    };
  }
  if (legacyAccent) {
    return {
      ...base,
      primary: legacyAccent,
      accentColor: legacyAccent,
    };
  }
  return base;
}

export function parseThemeSettings(raw: unknown): ThemeSettings {
  if (!raw || typeof raw !== "object") return { ...DEFAULT_THEME_SETTINGS };
  const obj = raw as Record<string, unknown>;
  const legacyAccent =
    typeof obj.accentColor === "string" ? obj.accentColor.trim() : "";
  const colors = parseColors(obj.colors, legacyAccent);
  if (legacyAccent && !obj.colors) {
    colors.primary = legacyAccent;
    colors.accentColor = legacyAccent;
  }
  if (!colors.accentColor && colors.primary !== DEFAULT_THEME_COLORS.primary) {
    colors.accentColor = colors.primary;
  }

  const fonts = parseThemeFonts(obj.fonts);

  return {
    logoUrl: asNullableUrl(obj.logoUrl),
    faviconUrl: asNullableUrl(obj.faviconUrl),
    heroImageUrl: asNullableUrl(obj.heroImageUrl),
    colors,
    fonts,
    headingFont: pickFontId(obj.headingFont, fonts, fonts[0]?.id ?? ""),
    bodyFont: pickFontId(obj.bodyFont, fonts, fonts[0]?.id ?? ""),
    headingWeight: pickEnum(obj.headingWeight, ["medium", "semibold", "bold"], "semibold"),
    baseFontSize: pickEnum(obj.baseFontSize, ["sm", "md", "lg"], "md"),
    pageWidth: pickEnum(obj.pageWidth, ["narrow", "default", "wide", "full"], "default"),
    sectionSpacing: pickEnum(
      obj.sectionSpacing,
      ["compact", "default", "relaxed", "airy"],
      "default",
    ),
    cornerRadius: pickEnum(obj.cornerRadius, ["sharp", "soft", "rounded", "pill"], "rounded"),
    buttonStyle: pickEnum(obj.buttonStyle, ["solid", "outline", "soft"], "solid"),
    headerStyle: pickEnum(obj.headerStyle, ["minimal", "branded", "centered"], "minimal"),
    stickyHeader: obj.stickyHeader === true,
    showShopName: obj.showShopName !== false,
    showHeaderMenu: obj.showHeaderMenu !== false,
    showFooterMenu: obj.showFooterMenu !== false,
    headerMenuHandle:
      typeof obj.headerMenuHandle === "string" && obj.headerMenuHandle.trim()
        ? obj.headerMenuHandle.trim()
        : "main-menu",
    footerMenuHandle:
      typeof obj.footerMenuHandle === "string" && obj.footerMenuHandle.trim()
        ? obj.footerMenuHandle.trim()
        : "footer",
    layoutSettings: parseLayoutSettings(obj.layoutSettings),
    useLiquidHeader: obj.useLiquidHeader === true,
    headerLiquidHandle:
      typeof obj.headerLiquidHandle === "string" && obj.headerLiquidHandle.trim()
        ? obj.headerLiquidHandle.trim()
        : null,
    useLiquidFooter: obj.useLiquidFooter === true,
    footerLiquidHandle:
      typeof obj.footerLiquidHandle === "string" && obj.footerLiquidHandle.trim()
        ? obj.footerLiquidHandle.trim()
        : null,
    customCss:
      typeof obj.customCss === "string" ? sanitizeCustomCss(obj.customCss) : "",
  };
}

function parseLayoutSettings(raw: unknown): Record<string, string | number | boolean | null> {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return {};
  const out: Record<string, string | number | boolean | null> = {};
  for (const [key, value] of Object.entries(raw as Record<string, unknown>)) {
    if (
      typeof value === "string" ||
      typeof value === "number" ||
      typeof value === "boolean" ||
      value === null
    ) {
      out[key] = value;
    }
  }
  return out;
}

export function sanitizeCustomCss(css: string): string {
  const trimmed = css.trim();
  if (!trimmed || trimmed.includes("<")) return "";
  return trimmed.slice(0, 12000);
}

export function themeSettingsEqual(a: ThemeSettings, b: ThemeSettings): boolean {
  return JSON.stringify(a) === JSON.stringify(b);
}

export function themeFontCssFamily(font: ThemeFontDefinition): string {
  if (font.fallback?.trim()) {
    return `${font.family}, ${font.fallback}`;
  }
  return font.family;
}

/** Resolve a theme font id to its definition. */
export function resolveThemeFont(
  settings: ThemeSettings,
  id: string,
): ThemeFontDefinition {
  if (id) {
    const match = settings.fonts.find((font) => font.id === id);
    if (match) return match;
  }
  return settings.fonts[0] ?? SYSTEM_FONT_FALLBACK;
}

export type ThemeFontStylesheets = {
  googleHref: string | null;
  customUrls: string[];
};

/** Stylesheets to inject for all fonts declared on the theme. */
export function themeFontStylesheets(settings: ThemeSettings): ThemeFontStylesheets {
  const googleFamilies = new Set<string>();
  const customUrls = new Set<string>();

  for (const font of settings.fonts) {
    if (font.provider === "google" && font.googleFamily) {
      googleFamilies.add(font.googleFamily);
    }
    if (font.provider === "custom" && font.cssUrl) {
      customUrls.add(font.cssUrl);
    }
  }

  return {
    googleHref:
      googleFamilies.size > 0
        ? `https://fonts.googleapis.com/css2?${[...googleFamilies].map((f) => `family=${f}`).join("&")}&display=swap`
        : null,
    customUrls: [...customUrls],
  };
}

/** Resolved primary color (preset accent or custom primary). */
export function themePrimaryColor(settings: ThemeSettings | null | undefined): string {
  const colors = settings?.colors ?? DEFAULT_THEME_COLORS;
  return colors.accentColor || colors.primary;
}

export function themeCssVariables(settings: ThemeSettings): Record<string, string> {
  const heading = resolveThemeFont(settings, settings.headingFont);
  const body = resolveThemeFont(settings, settings.bodyFont);
  const primary = themePrimaryColor(settings);
  const primaryText = settings.colors.primaryText;

  return {
    "--sf-page-width": PAGE_WIDTHS[settings.pageWidth],
    "--sf-section-gap": SECTION_GAPS[settings.sectionSpacing],
    "--sf-radius": CORNER_RADII[settings.cornerRadius],
    "--sf-radius-sm": settings.cornerRadius === "sharp" ? "0px" : "0.5rem",
    "--sf-bg": settings.colors.background,
    "--sf-surface": settings.colors.surface,
    "--sf-text": settings.colors.text,
    "--sf-text-muted": settings.colors.textMuted,
    "--sf-border": settings.colors.border,
    "--sf-primary": primary,
    "--sf-primary-text": primaryText,
    "--sf-heading-font": themeFontCssFamily(heading),
    "--sf-body-font": themeFontCssFamily(body),
    "--sf-heading-weight": HEADING_WEIGHTS[settings.headingWeight],
    "--sf-base-size": BASE_FONT_SIZES[settings.baseFontSize],
    "--accent": primary,
    "--accent-fg": primaryText,
    fontFamily: themeFontCssFamily(body),
    fontSize: BASE_FONT_SIZES[settings.baseFontSize],
    color: settings.colors.text,
    backgroundColor: settings.colors.background,
  };
}

export function themeSettingsFromFormData(formData: FormData): ThemeSettings {
  const json = formData.get("settingsJson");
  if (typeof json === "string" && json.trim()) {
    try {
      return parseThemeSettings(JSON.parse(json));
    } catch {
      // fall through
    }
  }
  return parseThemeSettings({
    logoUrl: String(formData.get("logoUrl") ?? "").trim() || null,
    heroImageUrl: String(formData.get("heroImageUrl") ?? "").trim() || null,
    accentColor: String(formData.get("accentColor") ?? "").trim(),
    headingFont: formData.get("headingFont"),
    bodyFont: formData.get("bodyFont"),
  });
}
