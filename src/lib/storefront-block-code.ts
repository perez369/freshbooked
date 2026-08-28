import { prisma } from "@/lib/prisma";
import { defaultBlockCodeRows } from "@/lib/storefront-block-code-defaults";
import {
  parseBlockSchema,
  type BlockSchema,
} from "@/lib/storefront-block-schema";
import {
  sanitizeLiquidHandle,
  sanitizeLiquidSource,
  MAX_LIQUID_SOURCE_CHARS,
} from "@/lib/storefront-liquid";
import {
  sanitizeCssSource,
  themeStylesheetPath,
  THEME_SHARED_CSS_HANDLE,
} from "@/lib/storefront-theme-styles";
import { ensureActiveShopTheme } from "@/lib/shop-theme";

export { MAX_LIQUID_SOURCE_CHARS };

export const MAX_SCHEMA_SOURCE_CHARS = 40_000;

export type BlockCodeDto = {
  id: string;
  handle: string;
  title: string;
  system: boolean;
  liquidSource: string;
  schemaSource: string;
  cssSource: string;
  schema: BlockSchema | null;
  schemaError: string | null;
};

export type BlockCodeFileKind = "liquid" | "schema" | "css";

export type BlockCodeFileRef = {
  handle: string;
  kind: BlockCodeFileKind;
  /** Display path e.g. hero.liquid or styles/hero.css */
  path: string;
  /** styles/theme.css is stored on ShopTheme.sharedCssSource */
  shared?: boolean;
};

export type BlockCodeFileTreeDir = {
  type: "dir";
  name: string;
  files: BlockCodeFileRef[];
};

export function blockCodeFilePath(handle: string, kind: BlockCodeFileKind): string {
  if (kind === "css") return themeStylesheetPath(handle);
  if (kind === "liquid") return `sections/${handle}.liquid`;
  return `schemas/${handle}.schema`;
}

export function blockCodeFileName(path: string): string {
  const slash = path.lastIndexOf("/");
  return slash >= 0 ? path.slice(slash + 1) : path;
}

export function parseBlockCodeFilePath(path: string): BlockCodeFileRef | null {
  const trimmed = path.trim().replace(/^\/+/, "");

  const stylesMatch = trimmed.match(/^styles\/([a-z0-9-]+)\.css$/i);
  if (stylesMatch) {
    const handle = stylesMatch[1].toLowerCase();
    return {
      handle,
      kind: "css",
      path: themeStylesheetPath(handle),
      shared: handle === THEME_SHARED_CSS_HANDLE,
    };
  }

  const liquidMatch = trimmed.match(/^(?:sections\/)?([a-z0-9-]+)\.liquid$/i);
  if (liquidMatch) {
    const handle = liquidMatch[1].toLowerCase();
    return { handle, kind: "liquid", path: blockCodeFilePath(handle, "liquid") };
  }

  const schemaMatch = trimmed.match(/^(?:schemas\/)?([a-z0-9-]+)\.schema$/i);
  if (schemaMatch) {
    const handle = schemaMatch[1].toLowerCase();
    return { handle, kind: "schema", path: blockCodeFilePath(handle, "schema") };
  }

  return null;
}

const BLOCK_CODE_DIR_ORDER = ["sections", "schemas", "styles"] as const;

function sortBlockCodeFiles(files: BlockCodeFileRef[]): BlockCodeFileRef[] {
  return [...files].sort((a, b) => {
    if (a.path === themeStylesheetPath(THEME_SHARED_CSS_HANDLE)) return -1;
    if (b.path === themeStylesheetPath(THEME_SHARED_CSS_HANDLE)) return 1;
    if (a.handle === "layout" && b.handle !== "layout") return -1;
    if (b.handle === "layout" && a.handle !== "layout") return 1;
    return a.path.localeCompare(b.path);
  });
}

export function buildBlockCodeFileTree(files: BlockCodeFileRef[]): BlockCodeFileTreeDir[] {
  const byDir = new Map<string, BlockCodeFileRef[]>();
  for (const file of files) {
    const slash = file.path.indexOf("/");
    const dir = slash >= 0 ? file.path.slice(0, slash) : "other";
    const bucket = byDir.get(dir) ?? [];
    bucket.push(file);
    byDir.set(dir, bucket);
  }

  const dirs: BlockCodeFileTreeDir[] = [];
  for (const name of BLOCK_CODE_DIR_ORDER) {
    const bucket = byDir.get(name);
    if (!bucket?.length) continue;
    dirs.push({ type: "dir", name, files: sortBlockCodeFiles(bucket) });
    byDir.delete(name);
  }

  for (const [name, bucket] of [...byDir.entries()].sort(([a], [b]) => a.localeCompare(b))) {
    if (bucket.length === 0) continue;
    dirs.push({ type: "dir", name, files: sortBlockCodeFiles(bucket) });
  }

  return dirs;
}

function toDto(row: {
  id: string;
  handle: string;
  title: string;
  system: boolean;
  liquidSource: string;
  schemaSource: string;
  cssSource: string;
}): BlockCodeDto {
  const parsed = parseBlockSchema(row.schemaSource);
  return {
    id: row.id,
    handle: row.handle,
    title: row.title,
    system: row.system,
    liquidSource: row.liquidSource,
    schemaSource: row.schemaSource,
    cssSource: row.cssSource,
    schema: parsed.schema ?? null,
    schemaError: parsed.error ?? null,
  };
}

async function resolveThemeId(shopId: string, shopThemeId?: string) {
  if (shopThemeId) {
    const row = await prisma.shopTheme.findFirst({
      where: { id: shopThemeId, shopId },
      select: { id: true },
    });
    if (!row) return null;
    return row.id;
  }
  return (await ensureActiveShopTheme(shopId)).shopThemeId;
}

export async function listShopBlockCodes(
  shopId: string,
  shopThemeId?: string,
): Promise<BlockCodeDto[]> {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return [];
  const rows = await prisma.shopStorefrontBlockCode.findMany({
    where: { shopThemeId: themeId },
    orderBy: [{ system: "desc" }, { title: "asc" }],
  });
  return rows.map(toDto);
}

export async function ensureDefaultBlockCodes(shopId: string, shopThemeId?: string) {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return;
  const existing = await prisma.shopStorefrontBlockCode.findMany({
    where: { shopThemeId: themeId },
    select: { handle: true },
  });
  const have = new Set(existing.map((r) => r.handle));
  const missing = defaultBlockCodeRows(shopId, themeId).filter(
    (row) => !have.has(row.handle),
  );
  if (missing.length === 0) return;
  await prisma.shopStorefrontBlockCode.createMany({ data: missing });
}

export async function getThemeSharedCssSource(
  shopId: string,
  shopThemeId?: string,
): Promise<string> {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return "";
  const row = await prisma.shopTheme.findFirst({
    where: { id: themeId, shopId },
    select: { sharedCssSource: true },
  });
  return row?.sharedCssSource ?? "";
}

export async function getBlockCodeByHandle(
  shopId: string,
  handle: string,
  shopThemeId?: string,
) {
  const themeId = await resolveThemeId(shopId, shopThemeId);
  if (!themeId) return null;
  const row = await prisma.shopStorefrontBlockCode.findUnique({
    where: { shopThemeId_handle: { shopThemeId: themeId, handle } },
  });
  return row ? toDto(row) : null;
}

export function sanitizeSchemaSource(source: string): string {
  return source.trim().slice(0, MAX_SCHEMA_SOURCE_CHARS);
}

export function validateBlockCodeWrite(input: {
  handle: string;
  title?: string;
  liquidSource?: string;
  schemaSource?: string;
  cssSource?: string;
}) {
  const handle = sanitizeLiquidHandle(input.handle);
  if (!handle) return { error: "Handle must use lowercase letters, numbers, and hyphens." };

  const title = (input.title ?? handle).trim();
  if (!title) return { error: "Title is required." };

  const liquidSource =
    input.liquidSource !== undefined
      ? sanitizeLiquidSource(input.liquidSource)
      : undefined;
  const schemaSource =
    input.schemaSource !== undefined
      ? sanitizeSchemaSource(input.schemaSource)
      : undefined;
  const cssSource =
    input.cssSource !== undefined ? sanitizeCssSource(input.cssSource) : undefined;

  if (schemaSource !== undefined) {
    const parsed = parseBlockSchema(schemaSource);
    if (parsed.error) return { error: parsed.error };
  }

  return { handle, title, liquidSource, schemaSource, cssSource };
}

export function listBlockCodeFiles(codes: BlockCodeDto[]): BlockCodeFileRef[] {
  const ordered = [...codes].sort((a, b) => {
    if (a.handle === "layout") return -1;
    if (b.handle === "layout") return 1;
    return a.title.localeCompare(b.title);
  });
  const files: BlockCodeFileRef[] = [
    {
      handle: THEME_SHARED_CSS_HANDLE,
      kind: "css",
      path: themeStylesheetPath(THEME_SHARED_CSS_HANDLE),
      shared: true,
    },
  ];
  for (const code of ordered) {
    files.push({
      handle: code.handle,
      kind: "liquid",
      path: blockCodeFilePath(code.handle, "liquid"),
    });
    files.push({
      handle: code.handle,
      kind: "schema",
      path: blockCodeFilePath(code.handle, "schema"),
    });
    files.push({
      handle: code.handle,
      kind: "css",
      path: blockCodeFilePath(code.handle, "css"),
    });
  }
  return files;
}
