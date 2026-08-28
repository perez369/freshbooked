"use client";

import { useActionState, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { saveThemeDraft, type ThemeFormState } from "@/app/actions/theme";
import { MediaLibraryPicker } from "@/components/media-library-picker";
import {
  ColorField,
  RadioCards,
  SelectField,
  ThemeTabs,
  ToggleField,
} from "@/components/theme-form-fields";
import type { MediaAssetDto } from "@/lib/shop-media";
import type { ShopThemeState } from "@/lib/shop-theme";
import type { MenuDto } from "@/lib/storefront-menus";
import {
  DEFAULT_THEME_COLORS,
  STOREFRONT_ACCENT_COLORS,
  type ThemeSettings,
} from "@/lib/storefront-theme";
import { btn, cardText, input, labelUpper } from "@/lib/ui-classes";

const TABS = [
  { id: "branding", label: "Branding" },
  { id: "colors", label: "Colors" },
  { id: "typography", label: "Typography" },
  { id: "layout", label: "Layout" },
  { id: "advanced", label: "Advanced" },
] as const;

type TabId = (typeof TABS)[number]["id"];

export function StorefrontSiteSettingsPanel(props: {
  theme: ShopThemeState;
  shopThemeId: string;
  mediaAssets: MediaAssetDto[];
  menus: MenuDto[];
  onThemeChange?: (theme: ShopThemeState) => void;
}) {
  const router = useRouter();
  const [tab, setTab] = useState<TabId>("branding");
  const [settings, setSettings] = useState<ThemeSettings>(props.theme.draftSettings);
  const [state, action, pending] = useActionState(saveThemeDraft, {} as ThemeFormState);

  useEffect(() => {
    setSettings(props.theme.draftSettings);
  }, [props.theme]);

  useEffect(() => {
    if (state.ok && state.theme) {
      props.onThemeChange?.(state.theme);
      router.refresh();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.ok, state.theme, router]);

  function notifyPreview(next: ThemeSettings) {
    props.onThemeChange?.({
      ...props.theme,
      draftSettings: next,
      hasUnpublishedChanges: true,
    });
  }

  function patch(partial: Partial<ThemeSettings>) {
    let next!: ThemeSettings;
    setSettings((prev) => {
      next = { ...prev, ...partial };
      return next;
    });
    notifyPreview(next);
  }

  function patchColors(colorPatch: Partial<ThemeSettings["colors"]>) {
    let next!: ThemeSettings;
    setSettings((prev) => {
      next = {
        ...prev,
        colors: { ...prev.colors, ...colorPatch },
      };
      return next;
    });
    notifyPreview(next);
  }

  function applyAccentPreset(accent: string) {
    if (!accent) {
      patchColors({ accentColor: "", primary: DEFAULT_THEME_COLORS.primary });
      return;
    }
    patchColors({ accentColor: accent, primary: accent, primaryText: "#ffffff" });
  }

  return (
    <div className="space-y-4">
      <p className={cardText}>
        Customize <span className="font-medium">{props.theme.themeName}</span> like a Shopify
        theme — global colors, typography, layout, and custom CSS. Section-specific styling is
        under each block.
      </p>

      <ThemeTabs tabs={[...TABS]} active={tab} onChange={(id) => setTab(id as TabId)} />

      <form action={action} className="space-y-5">
        <input type="hidden" name="shopThemeId" value={props.shopThemeId} />
        <input type="hidden" name="settingsJson" value={JSON.stringify(settings)} />

        {tab === "branding" ? (
          <>
            <p className={cardText}>
              Images are stored in your shop media library and saved as{" "}
              <code className="text-xs">shop-media:</code> references (not external URLs).
            </p>
            <MediaLibraryPicker
              label="Logo"
              value={settings.logoUrl}
              preferredRef="logo.png"
              initialAssets={props.mediaAssets}
              onChange={(logoUrl) => patch({ logoUrl })}
            />
            <MediaLibraryPicker
              label="Favicon"
              value={settings.faviconUrl}
              preferredRef="favicon.png"
              initialAssets={props.mediaAssets}
              onChange={(faviconUrl) => patch({ faviconUrl })}
            />
            <MediaLibraryPicker
              label="Default hero image"
              value={settings.heroImageUrl}
              initialAssets={props.mediaAssets}
              onChange={(heroImageUrl) => patch({ heroImageUrl })}
            />
            <RadioCards
              label="Header style"
              value={settings.headerStyle}
              options={[
                { value: "minimal", label: "Minimal", description: "Logo left, sign-in right" },
                { value: "branded", label: "Branded bar", description: "Primary color header band" },
                { value: "centered", label: "Centered", description: "Logo and name centered" },
              ]}
              onChange={(headerStyle) => patch({ headerStyle })}
            />
            <ToggleField
              label="Sticky header"
              checked={settings.stickyHeader}
              onChange={(stickyHeader) => patch({ stickyHeader })}
            />
            <ToggleField
              label="Show shop name when no logo"
              checked={settings.showShopName}
              onChange={(showShopName) => patch({ showShopName })}
            />
            <ToggleField
              label="Show header menu"
              checked={settings.showHeaderMenu}
              onChange={(showHeaderMenu) => patch({ showHeaderMenu })}
            />
            {settings.showHeaderMenu ? (
              <SelectField
                label="Header menu"
                value={settings.headerMenuHandle}
                options={props.menus.map((menu) => ({
                  value: menu.handle,
                  label: menu.title,
                }))}
                onChange={(headerMenuHandle) => patch({ headerMenuHandle })}
              />
            ) : null}
            <ToggleField
              label="Show footer menu"
              checked={settings.showFooterMenu}
              onChange={(showFooterMenu) => patch({ showFooterMenu })}
            />
            {settings.showFooterMenu ? (
              <SelectField
                label="Footer menu"
                value={settings.footerMenuHandle}
                options={props.menus.map((menu) => ({
                  value: menu.handle,
                  label: menu.title,
                }))}
                onChange={(footerMenuHandle) => patch({ footerMenuHandle })}
              />
            ) : null}
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Edit menu links from <span className="font-medium">Navigation menus</span> in the
              storefront sidebar.
            </p>
          </>
        ) : null}

        {tab === "colors" ? (
          <>
            <fieldset>
              <legend className={labelUpper}>Quick accent presets</legend>
              <div className="mt-2 grid gap-2">
                {STOREFRONT_ACCENT_COLORS.map((c) => (
                  <button
                    key={c.value || "default"}
                    type="button"
                    onClick={() => applyAccentPreset(c.value)}
                    className={`flex items-center gap-3 rounded-xl border px-3 py-2 text-left text-sm transition ${
                      (settings.colors.accentColor || "") === c.value
                        ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100"
                        : "border-zinc-200 dark:border-zinc-800"
                    }`}
                  >
                    {c.value ? (
                      <span
                        className="h-5 w-5 rounded-full border"
                        style={{ backgroundColor: c.value }}
                      />
                    ) : (
                      <span className="h-5 w-5 rounded-full border bg-zinc-100 dark:bg-zinc-800" />
                    )}
                    {c.label}
                  </button>
                ))}
              </div>
            </fieldset>
            <ColorField
              label="Primary / buttons"
              value={settings.colors.primary}
              fallback={DEFAULT_THEME_COLORS.primary}
              onChange={(primary) =>
                patchColors({ primary, accentColor: primary })
              }
            />
            <ColorField
              label="Primary text"
              value={settings.colors.primaryText}
              fallback={DEFAULT_THEME_COLORS.primaryText}
              onChange={(primaryText) => patchColors({ primaryText })}
            />
            <ColorField
              label="Page background"
              value={settings.colors.background}
              fallback={DEFAULT_THEME_COLORS.background}
              onChange={(background) => patchColors({ background })}
            />
            <ColorField
              label="Surface / cards"
              value={settings.colors.surface}
              fallback={DEFAULT_THEME_COLORS.surface}
              onChange={(surface) => patchColors({ surface })}
            />
            <ColorField
              label="Body text"
              value={settings.colors.text}
              fallback={DEFAULT_THEME_COLORS.text}
              onChange={(text) => patchColors({ text })}
            />
            <ColorField
              label="Muted text"
              value={settings.colors.textMuted}
              fallback={DEFAULT_THEME_COLORS.textMuted}
              onChange={(textMuted) => patchColors({ textMuted })}
            />
            <ColorField
              label="Borders"
              value={settings.colors.border}
              fallback={DEFAULT_THEME_COLORS.border}
              onChange={(border) => patchColors({ border })}
            />
          </>
        ) : null}

        {tab === "typography" ? (
          <>
            <p className={cardText}>
              Fonts are declared by this theme in{" "}
              <code className="text-xs">theme.json</code> (<code className="text-xs">settings.fonts</code>
              ). Choose which declared font is used for headings and body text. To add typefaces,
              edit the theme package and re-import, or use{" "}
              <code className="text-xs">@font-face</code> in Custom CSS.
            </p>
            {settings.fonts.length === 0 ? (
              <p className="text-sm text-amber-700 dark:text-amber-400">
                This theme has no fonts declared. Import a theme package with{" "}
                <code className="text-xs">settings.fonts</code> or add Custom CSS.
              </p>
            ) : (
              <>
            <label>
              <span className={labelUpper}>Heading font</span>
              <select
                className={input}
                value={settings.headingFont}
                onChange={(e) => patch({ headingFont: e.target.value })}
              >
                {settings.fonts.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelUpper}>Body font</span>
              <select
                className={input}
                value={settings.bodyFont}
                onChange={(e) => patch({ bodyFont: e.target.value })}
              >
                {settings.fonts.map((font) => (
                  <option key={font.id} value={font.id}>
                    {font.label}
                  </option>
                ))}
              </select>
            </label>
              </>
            )}
            <SelectField
              label="Heading weight"
              value={settings.headingWeight}
              options={[
                { value: "medium", label: "Medium" },
                { value: "semibold", label: "Semibold" },
                { value: "bold", label: "Bold" },
              ]}
              onChange={(headingWeight) => patch({ headingWeight })}
            />
            <SelectField
              label="Base font size"
              value={settings.baseFontSize}
              options={[
                { value: "sm", label: "Small" },
                { value: "md", label: "Medium" },
                { value: "lg", label: "Large" },
              ]}
              onChange={(baseFontSize) => patch({ baseFontSize })}
            />
          </>
        ) : null}

        {tab === "layout" ? (
          <>
            <RadioCards
              label="Page width"
              value={settings.pageWidth}
              options={[
                { value: "narrow", label: "Narrow", description: "Focused content column" },
                { value: "default", label: "Standard", description: "Balanced default width" },
                { value: "wide", label: "Wide", description: "More horizontal space" },
                { value: "full", label: "Full bleed", description: "Edge to edge sections" },
              ]}
              onChange={(pageWidth) => patch({ pageWidth })}
            />
            <SelectField
              label="Space between sections"
              value={settings.sectionSpacing}
              options={[
                { value: "compact", label: "Compact" },
                { value: "default", label: "Default" },
                { value: "relaxed", label: "Relaxed" },
                { value: "airy", label: "Airy" },
              ]}
              onChange={(sectionSpacing) => patch({ sectionSpacing })}
            />
            <SelectField
              label="Corner radius"
              value={settings.cornerRadius}
              options={[
                { value: "sharp", label: "Sharp" },
                { value: "soft", label: "Soft" },
                { value: "rounded", label: "Rounded" },
                { value: "pill", label: "Pill" },
              ]}
              onChange={(cornerRadius) => patch({ cornerRadius })}
            />
            <RadioCards
              label="Button style"
              value={settings.buttonStyle}
              options={[
                { value: "solid", label: "Solid fill" },
                { value: "outline", label: "Outline" },
                { value: "soft", label: "Soft tint" },
              ]}
              onChange={(buttonStyle) => patch({ buttonStyle })}
            />
          </>
        ) : null}

        {tab === "advanced" ? (
          <>
            <label className="block">
              <span className={labelUpper}>Custom CSS</span>
              <textarea
                rows={8}
                value={settings.customCss}
                onChange={(e) => patch({ customCss: e.target.value })}
                placeholder={`.sf-section {\n  /* your overrides */\n}`}
                className={`${input} font-mono text-xs`}
              />
            </label>
            <p className="text-xs text-zinc-500 dark:text-zinc-400">
              Scoped to your storefront. Do not include HTML tags. Changes apply after publish.
            </p>
          </>
        ) : null}

        {state.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        {state.ok ? (
          <p className="text-sm text-green-700 dark:text-green-400">Draft saved.</p>
        ) : null}

        <button type="submit" disabled={pending} className={btn}>
          {pending ? "Saving…" : "Save theme draft"}
        </button>
      </form>
    </div>
  );
}
