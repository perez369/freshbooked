import {
  DEFAULT_THEME_SETTINGS,
  type ThemeSettings,
} from "@/lib/storefront-theme";

/** Default settings for the first-party Classic theme install (includes declared fonts). */
export const CLASSIC_THEME_SETTINGS: ThemeSettings = {
  ...DEFAULT_THEME_SETTINGS,
  fonts: [
    {
      id: "sans",
      label: "Sans",
      family: "Inter",
      fallback: "ui-sans-serif, system-ui, sans-serif",
      provider: "google",
      googleFamily: "Inter:wght@400;500;600;700",
    },
    {
      id: "display",
      label: "Display",
      family: "Playfair Display",
      fallback: "ui-serif, Georgia, serif",
      provider: "google",
      googleFamily: "Playfair+Display:wght@500;600;700",
    },
  ],
  headingFont: "display",
  bodyFont: "sans",
};

export function classicThemeSettingsFromAccent(accentColor: string | null): ThemeSettings {
  const accent = accentColor?.trim() || "";
  if (!accent) return { ...CLASSIC_THEME_SETTINGS };
  return {
    ...CLASSIC_THEME_SETTINGS,
    colors: {
      ...CLASSIC_THEME_SETTINGS.colors,
      primary: accent,
      accentColor: accent,
    },
  };
}
