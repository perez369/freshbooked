export const CONTENT_BLOCK_KINDS = [
  { value: "text", label: "Text" },
  { value: "notice", label: "Notice / Announcement" },
  { value: "hours", label: "Business hours" },
  { value: "policy", label: "Policy" },
] as const;

export type ContentBlockKind = (typeof CONTENT_BLOCK_KINDS)[number]["value"];

export function contentBlockKindLabel(kind: string) {
  return CONTENT_BLOCK_KINDS.find((k) => k.value === kind)?.label ?? kind;
}
