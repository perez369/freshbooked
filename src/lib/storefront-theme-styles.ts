/** Theme stylesheet sanitization and page injection. */

export const MAX_CSS_SOURCE_CHARS = 100_000;
export const THEME_SHARED_CSS_HANDLE = "theme";
export const STYLESHEETS_LIQUID_VAR = "stylesheets";

export function sanitizeCssSource(source: string): string {
  return source
    .replace(/<\/style/gi, "<\\/style")
    .trim()
    .slice(0, MAX_CSS_SOURCE_CHARS);
}

export function themeStylesheetPath(handle: string): string {
  return `styles/${handle}.css`;
}

export function parseThemeStylesheetPath(path: string): { handle: string; shared: boolean } | null {
  const trimmed = path.trim().replace(/^\/+/, "");
  const match = trimmed.match(/^styles\/([a-z0-9-]+)\.css$/i);
  if (!match) return null;
  const handle = match[1].toLowerCase();
  return { handle, shared: handle === THEME_SHARED_CSS_HANDLE };
}

export function buildPageStylesheets(input: {
  sharedCss: string;
  blockCodes: Array<{ handle: string; cssSource: string }>;
  visibleBlockTypes: Set<string>;
}): string {
  const parts: string[] = [];

  const pushStyle = (name: string, css: string) => {
    const trimmed = sanitizeCssSource(css);
    if (!trimmed) return;
    parts.push(`<style data-sf-style="${name}">\n${trimmed}\n</style>`);
  };

  pushStyle(THEME_SHARED_CSS_HANDLE, input.sharedCss);

  const layout = input.blockCodes.find((code) => code.handle === "layout");
  if (layout) pushStyle("layout", layout.cssSource);

  for (const code of input.blockCodes) {
    if (code.handle === "layout") continue;
    if (!input.visibleBlockTypes.has(code.handle)) continue;
    pushStyle(code.handle, code.cssSource);
  }

  return parts.join("\n");
}

export function injectStylesheetsIntoPageHtml(pageHtml: string, stylesheets: string): string {
  if (!stylesheets.trim()) return pageHtml;
  if (pageHtml.includes(`{{ ${STYLESHEETS_LIQUID_VAR} }}`)) {
    return pageHtml.replaceAll(`{{ ${STYLESHEETS_LIQUID_VAR} }}`, stylesheets);
  }
  return `${stylesheets}\n${pageHtml}`;
}
