import { Liquid } from "liquidjs";

export const MAX_LIQUID_SOURCE_CHARS = 50_000;

export function sanitizeLiquidSource(source: string): string {
  return source.trim().slice(0, MAX_LIQUID_SOURCE_CHARS);
}

export function sanitizeLiquidHandle(raw: string): string | null {
  const handle = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!handle || handle.length > 64) return null;
  return handle;
}

/** Lightweight engine for one-off previews without full store context. */
export function createBasicLiquidEngine(templates: Record<string, string> = {}) {
  return new Liquid({
    strictFilters: false,
    strictVariables: false,
    lenientIf: true,
    relativeReference: false,
    templates,
    cache: false,
  });
}
