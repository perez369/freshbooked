export const STOREFRONT_BLOCK_TYPES = [
  "hero",
  "about",
  "services",
  "staff",
  "booking",
  "booking_wizard",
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
  "booking_wizard",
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
  booking: "Booking form",
  booking_wizard: "Step-by-step booking",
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
  booking: "Online appointment booking form.",
  booking_wizard: "Guided booking flow: staff, service, then date and time.",
  contact: "Email, phone, and address from storefront settings.",
  content: "A custom text section you created in Content.",
  plans: "Subscription tiers, pricing, and what's included.",
  calendar_subscribe: "Invite members to add your calendar (opens the follow page).",
};

export function isStorefrontBlockType(value: string): value is StorefrontBlockType {
  return (STOREFRONT_BLOCK_TYPES as readonly string[]).includes(value);
}

export type StorefrontLayoutItem = {
  id: string;
  blockType: StorefrontBlockType;
  contentBlockId: string | null;
  contentTitle: string | null;
  sortOrder: number;
  visible: boolean;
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
