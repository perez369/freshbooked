export const STOREFRONT_BLOCK_TYPES = [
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

export type StorefrontBlockType = (typeof STOREFRONT_BLOCK_TYPES)[number];

export const BUILTIN_STOREFRONT_BLOCKS: StorefrontBlockType[] = [
  "hero",
  "about",
  "services",
  "staff",
  "booking",
  "contact",
  "calendar_subscribe",
];

/** Built-in sections for content creator storefronts (no booking). */
export const CONTENT_CREATOR_BUILTIN_BLOCKS: StorefrontBlockType[] = [
  "hero",
  "about",
  "plans",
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

export const STOREFRONT_BLOCK_LABELS: Record<StorefrontBlockType, string> = {
  hero: "Hero headline",
  about: "About",
  services: "Services list",
  staff: "Staff / team",
  booking: "Booking",
  contact: "Contact info",
  content: "Custom content",
  plans: "Membership plans",
  calendar_subscribe: "Calendar subscribe",
};

export const STOREFRONT_BLOCK_DESCRIPTIONS: Record<StorefrontBlockType, string> = {
  hero: "Main headline and intro text at the top of your page.",
  about: "About section from your storefront settings.",
  services: "List of bookable services and prices.",
  staff: "Team members with optional Instagram profiles.",
  booking: "Online appointment booking (form or step-by-step wizard).",
  contact: "Email, phone, and address from storefront settings.",
  content: "A custom text section you created in Content.",
  plans: "Subscription tiers, pricing, and what's included.",
  calendar_subscribe: "Invite members to add your calendar (opens the follow page).",
};

export function isStorefrontBlockType(value: string): value is StorefrontBlockType {
  return (STOREFRONT_BLOCK_TYPES as readonly string[]).includes(value);
}

/** Builtin blocks available in the layout editor for a shop's enabled features. */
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
  return blocks;
}

/** Initial storefront layout when a shop is created (no existing blocks). */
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

export function layoutItemLabel(item: StorefrontLayoutItem): string {
  if (item.blockType === "content" && item.contentTitle) {
    return item.contentTitle;
  }
  return STOREFRONT_BLOCK_LABELS[item.blockType];
}

export function layoutItemDescription(item: StorefrontLayoutItem): string {
  if (item.blockType === "content") {
    return "Custom content block";
  }
  return STOREFRONT_BLOCK_DESCRIPTIONS[item.blockType];
}
