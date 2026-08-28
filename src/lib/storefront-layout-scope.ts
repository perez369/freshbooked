/** Homepage blocks use shopPageId = null. */
export function layoutScopeWhere(
  shopThemeId: string,
  shopPageId?: string | null,
) {
  return {
    shopThemeId,
    shopPageId: shopPageId ?? null,
  };
}
