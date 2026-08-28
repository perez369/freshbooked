import JSZip from "jszip";
import { prisma } from "@/lib/prisma";
import {
  parseThemeSettings,
  type ThemeSettings,
} from "@/lib/storefront-theme";
import { createShopThemeInstall } from "@/lib/shop-theme";
import { sanitizeLiquidHandle } from "@/lib/storefront-liquid";
import { parseBlockSchema } from "@/lib/storefront-block-schema";
import {
  MAX_LIQUID_SOURCE_CHARS,
  MAX_SCHEMA_SOURCE_CHARS,
  sanitizeSchemaSource,
} from "@/lib/storefront-block-code";
import { sanitizeLiquidSource } from "@/lib/storefront-liquid";
import {
  sanitizeCssSource,
  THEME_SHARED_CSS_HANDLE,
} from "@/lib/storefront-theme-styles";
import {
  importThemeMediaAsset,
  isThemePackageImageFilename,
  listShopMediaAssets,
  mediaValueToRefOrUrl,
  type MediaAssetDto,
} from "@/lib/shop-media";

export const THEME_PACKAGE_VERSION = 1;

type ThemePackageManifest = {
  format: "freshbooked-theme";
  version: number;
  name: string;
  settings: ThemeSettings;
};

type ThemePackageLayoutBlock = {
  blockType: string;
  sortOrder: number;
  visible: boolean;
  settings?: Record<string, unknown> | null;
  /** Content blocks are shop-owned; imported themes skip content instances. */
  contentBlockId?: null;
};

function safeName(name: string) {
  return name
    .trim()
    .replace(/[^\w\- ]+/g, "")
    .replace(/\s+/g, "-")
    .slice(0, 60) || "theme";
}

const SECTION_LIQUID_RE = /^sections\/([a-z0-9-]+)\.liquid$/i;
const SCHEMA_FILE_RE = /^schemas\/([a-z0-9-]+)\.schema$/i;
const LEGACY_SECTION_SCHEMA_RE = /^sections\/([a-z0-9-]+)\.schema$/i;
const STYLE_FILE_RE = /^styles\/([a-z0-9-]+)\.css$/i;

async function collectThemePackageBlockFiles(
  zip: JSZip,
  prefix: string,
): Promise<Map<string, { liquid?: string; schema?: string; css?: string }>> {
  const byHandle = new Map<string, { liquid?: string; schema?: string; css?: string }>();
  const paths = Object.keys(zip.files).filter(
    (path) =>
      !zip.files[path].dir &&
      path.startsWith(prefix) &&
      !path.includes("__MACOSX") &&
      !path.endsWith(".DS_Store"),
  );

  for (const path of paths) {
    const relativePath = path.slice(prefix.length);
    const liquidMatch = relativePath.match(SECTION_LIQUID_RE);
    if (liquidMatch) {
      const handle = sanitizeLiquidHandle(liquidMatch[1]);
      if (!handle) continue;
      const content = await zip.files[path].async("string");
      const entry = byHandle.get(handle) ?? {};
      entry.liquid = sanitizeLiquidSource(content).slice(0, MAX_LIQUID_SOURCE_CHARS);
      byHandle.set(handle, entry);
      continue;
    }

    const schemaMatch = relativePath.match(SCHEMA_FILE_RE);
    if (schemaMatch) {
      const handle = sanitizeLiquidHandle(schemaMatch[1]);
      if (!handle) continue;
      const content = await zip.files[path].async("string");
      const entry = byHandle.get(handle) ?? {};
      entry.schema = sanitizeSchemaSource(content).slice(0, MAX_SCHEMA_SOURCE_CHARS);
      byHandle.set(handle, entry);
      continue;
    }

    const legacySchemaMatch = relativePath.match(LEGACY_SECTION_SCHEMA_RE);
    if (legacySchemaMatch) {
      const handle = sanitizeLiquidHandle(legacySchemaMatch[1]);
      if (!handle) continue;
      const entry = byHandle.get(handle) ?? {};
      if (entry.schema) continue;
      const content = await zip.files[path].async("string");
      entry.schema = sanitizeSchemaSource(content).slice(0, MAX_SCHEMA_SOURCE_CHARS);
      byHandle.set(handle, entry);
      continue;
    }

    const styleMatch = relativePath.match(STYLE_FILE_RE);
    if (styleMatch) {
      const handle = sanitizeLiquidHandle(styleMatch[1]);
      if (!handle || handle === THEME_SHARED_CSS_HANDLE) continue;
      const content = await zip.files[path].async("string");
      const entry = byHandle.get(handle) ?? {};
      entry.css = sanitizeCssSource(content);
      byHandle.set(handle, entry);
    }
  }

  return byHandle;
}

function blockCodesFromPackageFiles(
  byHandle: Map<string, { liquid?: string; schema?: string; css?: string }>,
): Array<{
  handle: string;
  title: string;
  liquidSource: string;
  schemaSource: string;
  cssSource: string;
  system: boolean;
}> {
  const codes: Array<{
    handle: string;
    title: string;
    liquidSource: string;
    schemaSource: string;
    cssSource: string;
    system: boolean;
  }> = [];

  for (const [handle, files] of byHandle) {
    const schemaSource =
      files.schema ?? `{\n  "name": "${handle}",\n  "settings": []\n}`;
    const schemaCheck = parseBlockSchema(schemaSource);
    if (schemaCheck.error) {
      throw new Error(`Invalid schema for ${handle}: ${schemaCheck.error}`);
    }
    const title =
      schemaCheck.schema?.name?.trim() ||
      handle.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
    codes.push({
      handle,
      title,
      liquidSource: files.liquid ?? "",
      schemaSource,
      cssSource: files.css ?? "",
      system: handle === "layout",
    });
  }

  return codes;
}

function portableThemeSettings(
  settings: ThemeSettings,
  assets: MediaAssetDto[],
): ThemeSettings {
  return {
    ...settings,
    logoUrl: mediaValueToRefOrUrl(settings.logoUrl, assets),
    faviconUrl: mediaValueToRefOrUrl(settings.faviconUrl, assets),
    heroImageUrl: mediaValueToRefOrUrl(settings.heroImageUrl, assets),
  };
}

function portableBlockSettings(
  settings: Record<string, unknown> | null | undefined,
  assets: MediaAssetDto[],
): Record<string, unknown> | null {
  if (!settings) return null;
  const out: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(settings)) {
    if (typeof value === "string") {
      out[key] = mediaValueToRefOrUrl(value, assets) ?? value;
    } else {
      out[key] = value;
    }
  }
  return out;
}

async function readThemeSharedCss(zip: JSZip, prefix: string): Promise<string> {
  const themeCss = zipFileAt(zip, prefix, "styles/theme.css");
  if (!themeCss) return "";
  return sanitizeCssSource(await themeCss.async("string"));
}

async function importThemePackageAssets(
  shopId: string,
  zip: JSZip,
  prefix: string,
): Promise<string | null> {
  const assetRoot = `${prefix}assets/`;
  const paths = Object.keys(zip.files).filter(
    (path) =>
      !zip.files[path].dir &&
      path.startsWith(assetRoot) &&
      !path.slice(assetRoot.length).includes("/") &&
      !path.includes("__MACOSX") &&
      !path.endsWith(".DS_Store"),
  );

  for (const path of paths) {
    const filename = path.slice(assetRoot.length).trim();
    if (!filename || filename.startsWith(".")) continue;
    if (!isThemePackageImageFilename(filename)) continue;
    const bytes = Buffer.from(await zip.files[path].async("nodebuffer"));
    const result = await importThemeMediaAsset(shopId, filename, bytes);
    if (result.error) return `assets/${filename}: ${result.error}`;
  }

  return null;
}

export async function exportShopThemeZip(
  shopId: string,
  shopThemeId: string,
): Promise<{ error?: string; filename?: string; bytes?: Uint8Array }> {
  const theme = await prisma.shopTheme.findFirst({
    where: { id: shopThemeId, shopId },
    include: {
      blockCodes: { orderBy: { handle: "asc" } },
      storefrontBlocks: { orderBy: { sortOrder: "asc" } },
    },
  });
  if (!theme) return { error: "Theme not found." };

  const mediaAssets = await listShopMediaAssets(shopId);
  const settings = portableThemeSettings(
    parseThemeSettings(theme.draftSettings),
    mediaAssets,
  );
  const manifest: ThemePackageManifest = {
    format: "freshbooked-theme",
    version: THEME_PACKAGE_VERSION,
    name: theme.name,
    settings,
  };

  const layout: ThemePackageLayoutBlock[] = theme.storefrontBlocks
    .filter((b) => b.blockType !== "content")
    .map((b) => ({
      blockType: b.blockType,
      sortOrder: b.sortOrder,
      visible: b.visible,
      settings: portableBlockSettings(
        (b.settings as Record<string, unknown> | null) ?? null,
        mediaAssets,
      ),
      contentBlockId: null,
    }));

  const zip = new JSZip();
  zip.file("theme.json", JSON.stringify(manifest, null, 2));
  zip.file("layout.json", JSON.stringify(layout, null, 2));

  const sections = zip.folder("sections");
  const schemas = zip.folder("schemas");
  const styles = zip.folder("styles");
  if (sections && schemas) {
    for (const code of theme.blockCodes) {
      sections.file(`${code.handle}.liquid`, code.liquidSource);
      schemas.file(`${code.handle}.schema`, code.schemaSource);
      if (styles && code.cssSource.trim()) {
        styles.file(`${code.handle}.css`, code.cssSource);
      }
    }
  }
  if (styles && theme.sharedCssSource.trim()) {
    styles.file("theme.css", theme.sharedCssSource);
  }

  const bytes = await zip.generateAsync({ type: "uint8array", compression: "DEFLATE" });
  return {
    filename: `${safeName(theme.name)}.zip`,
    bytes,
  };
}

const THEME_PACKAGE_ROOT_ERROR =
  "theme.json is missing from the package. Zip the contents of the theme folder so theme.json is at the top level of the zip (not inside a subfolder).";

/** Accept both `theme.json` and `my-theme/theme.json` (common when zipping a folder on Windows). */
function detectThemePackagePrefix(zip: JSZip): { prefix: string; error?: string } {
  if (zip.file("theme.json")) return { prefix: "" };

  const paths = Object.keys(zip.files).filter(
    (path) =>
      !zip.files[path].dir &&
      !path.includes("__MACOSX") &&
      !path.endsWith(".DS_Store"),
  );

  const nestedThemePaths = paths.filter((path) => /^[^/]+\/theme\.json$/.test(path));
  if (nestedThemePaths.length === 1) {
    return { prefix: nestedThemePaths[0].replace(/theme\.json$/, "") };
  }
  if (nestedThemePaths.length > 1) {
    return {
      prefix: "",
      error:
        "Multiple theme.json files found in the zip. Keep only one theme per package.",
    };
  }

  return { prefix: "", error: THEME_PACKAGE_ROOT_ERROR };
}

function zipFileAt(zip: JSZip, prefix: string, relativePath: string) {
  return zip.file(`${prefix}${relativePath}`);
}

function parseManifest(raw: unknown): { error?: string; manifest?: ThemePackageManifest } {
  if (!raw || typeof raw !== "object") return { error: "Invalid theme.json." };
  const obj = raw as Record<string, unknown>;
  if (obj.format !== "freshbooked-theme") {
    return { error: "Not a FreshBooked theme package." };
  }
  const version = typeof obj.version === "number" ? obj.version : 0;
  if (version < 1 || version > THEME_PACKAGE_VERSION) {
    return { error: "Unsupported theme package version." };
  }
  const name = typeof obj.name === "string" ? obj.name.trim() : "";
  if (!name) return { error: "Theme package is missing a name." };
  const settings = parseThemeSettings(obj.settings);
  return {
    manifest: {
      format: "freshbooked-theme",
      version,
      name,
      settings,
    },
  };
}

export async function importShopThemeZip(
  shopId: string,
  file: ArrayBuffer | Uint8Array,
): Promise<{ error?: string; shopThemeId?: string }> {
  let zip: JSZip;
  try {
    zip = await JSZip.loadAsync(file);
  } catch {
    return { error: "Could not read zip file." };
  }

  const { prefix, error: prefixError } = detectThemePackagePrefix(zip);
  if (prefixError) return { error: prefixError };

  const themeFile = zipFileAt(zip, prefix, "theme.json");
  if (!themeFile) return { error: THEME_PACKAGE_ROOT_ERROR };

  let manifestRaw: unknown;
  try {
    manifestRaw = JSON.parse(await themeFile.async("string"));
  } catch {
    return { error: "theme.json is not valid JSON." };
  }

  const parsed = parseManifest(manifestRaw);
  if (parsed.error || !parsed.manifest) return { error: parsed.error ?? "Invalid package." };

  let layout: ThemePackageLayoutBlock[] = [];
  const layoutFile = zipFileAt(zip, prefix, "layout.json");
  if (layoutFile) {
    try {
      const raw = JSON.parse(await layoutFile.async("string"));
      if (Array.isArray(raw)) {
        layout = raw
          .filter((row) => row && typeof row === "object")
          .map((row, index) => {
            const r = row as Record<string, unknown>;
            const blockType =
              typeof r.blockType === "string" ? r.blockType.trim() : "";
            return {
              blockType,
              sortOrder: typeof r.sortOrder === "number" ? r.sortOrder : index,
              visible: r.visible !== false,
              settings:
                r.settings && typeof r.settings === "object"
                  ? (r.settings as Record<string, unknown>)
                  : null,
              contentBlockId: null as null,
            };
          })
          .filter((row) => row.blockType && row.blockType !== "content");
      }
    } catch {
      return { error: "layout.json is not valid JSON." };
    }
  }

  let codes: Array<{
    handle: string;
    title: string;
    liquidSource: string;
    schemaSource: string;
    cssSource: string;
    system: boolean;
  }> = [];

  try {
    const byHandle = await collectThemePackageBlockFiles(zip, prefix);
    codes = blockCodesFromPackageFiles(byHandle);
  } catch (err) {
    return {
      error: err instanceof Error ? err.message : "Invalid theme block files.",
    };
  }

  const sharedCssSource = await readThemeSharedCss(zip, prefix);

  const assetError = await importThemePackageAssets(shopId, zip, prefix);
  if (assetError) return { error: assetError };

  try {
    const created = await createShopThemeInstall({
      shopId,
      name: parsed.manifest.name,
      settings: parsed.manifest.settings,
      publishedSettings: parsed.manifest.settings,
      makeActive: false,
      sharedCssSource,
      codes,
      layout: layout.map((b, index) => ({
        blockType: b.blockType,
        sortOrder: b.sortOrder ?? index,
        visible: b.visible,
        settings: b.settings ?? null,
        contentBlockId: null,
      })),
    });
    return { shopThemeId: created.shopThemeId };
  } catch {
    return { error: "Failed to install theme package." };
  }
}
