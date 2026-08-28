/** Known system block handles (also seeded as .liquid / .schema code). */
export const SYSTEM_STOREFRONT_BLOCK_TYPES = [
  "hero",
  "about",
  "services",
  "staff",
  "booking",
  "contact",
  "content",
  "plans",
  "calendar_subscribe",
] as const;

export type SystemStorefrontBlockType = (typeof SYSTEM_STOREFRONT_BLOCK_TYPES)[number];

/** Any layout block type: system handle or custom Liquid block handle. */
export type StorefrontBlockType = string;

export const BUILTIN_STOREFRONT_BLOCKS: StorefrontBlockType[] = [
  "hero",
  "about",
  "services",
  "staff",
  "booking",
  "contact",
  "calendar_subscribe",
];

export const DEFAULT_STOREFRONT_LAYOUT: StorefrontBlockType[] = [
  "hero",
  "about",
  "services",
  "staff",
  "booking",
  "contact",
];

export const DEFAULT_CONTENT_CREATOR_STOREFRONT_LAYOUT: StorefrontBlockType[] = [
  "hero",
  "about",
  "plans",
  "contact",
];

export const STOREFRONT_BLOCK_LABELS: Record<string, string> = {
  hero: "Hero",
  about: "About",
  services: "Services",
  staff: "Team",
  booking: "Booking",
  contact: "Contact",
  content: "Custom content",
  plans: "Membership plans",
  calendar_subscribe: "Calendar subscribe",
  "rich-text": "Rich text",
};

export const STOREFRONT_BLOCK_DESCRIPTIONS: Record<string, string> = {
  hero: "Main headline and intro at the top of your page.",
  about: "About section powered by Liquid.",
  services: "List of bookable services and prices.",
  staff: "Team members.",
  booking: "Online appointment booking (interactive).",
  contact: "Email, phone, and address.",
  content: "A custom text section from Content.",
  plans: "Subscription tiers and pricing.",
  calendar_subscribe: "Invite members to follow your calendar.",
  "rich-text": "Freeform Liquid rich text section.",
};

/** Blocks that can appear more than once on a page. */
export const MULTI_INSTANCE_BLOCK_HANDLES = new Set(["content", "rich-text"]);

export function isMultiInstanceBlock(blockType: string): boolean {
  return MULTI_INSTANCE_BLOCK_HANDLES.has(blockType) || !SYSTEM_STOREFRONT_BLOCK_TYPES.includes(blockType as SystemStorefrontBlockType);
}

export function isStorefrontBlockType(value: string): boolean {
  return Boolean(value.trim());
}

export function builtinBlocksForFeatures(features: {
  scheduling: boolean;
  memberships: boolean;
  events: boolean;
}): StorefrontBlockType[] {
  const blocks: StorefrontBlockType[] = ["hero", "about"];
  if (features.scheduling) {
    blocks.push("services", "staff", "booking");
  }
  if (features.memberships) {
    blocks.push("plans");
  }
  blocks.push("contact");
  if (features.memberships || features.events) {
    blocks.push("calendar_subscribe");
  }
  blocks.push("rich-text");
  return blocks;
}

export function defaultLayoutForFeatures(features: {
  scheduling: boolean;
  memberships: boolean;
}): StorefrontBlockType[] {
  const blocks: StorefrontBlockType[] = ["hero", "about"];
  if (features.scheduling) {
    blocks.push("services", "staff", "booking");
  }
  if (features.memberships) {
    blocks.push("plans");
  }
  blocks.push("contact");
  return blocks;
}

export type StorefrontLayoutItem = {
  id: string;
  blockType: StorefrontBlockType;
  contentBlockId: string | null;
  contentTitle: string | null;
  sortOrder: number;
  visible: boolean;
  settings: Record<string, unknown> | null;
};

export function layoutItemLabel(
  item: StorefrontLayoutItem,
  codeTitleByHandle?: Record<string, string>,
): string {
  if (item.blockType === "content" && item.contentTitle) {
    return item.contentTitle;
  }
  return (
    codeTitleByHandle?.[item.blockType] ||
    STOREFRONT_BLOCK_LABELS[item.blockType] ||
    item.blockType
  );
}

export function layoutItemDescription(item: StorefrontLayoutItem): string {
  if (item.blockType === "content") {
    return "Custom content block";
  }
  return (
    STOREFRONT_BLOCK_DESCRIPTIONS[item.blockType] ||
    "Liquid block — edit code and schema in the Code editor."
  );
}
