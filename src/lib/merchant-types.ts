export const MERCHANT_TYPES = [
  "HAIR_SALON",
  "BARBER",
  "TUTOR",
  "CONTENT_CREATOR",
] as const;

export type MerchantType = (typeof MERCHANT_TYPES)[number];

export const MERCHANT_TYPE_LABELS: Record<MerchantType, string> = {
  HAIR_SALON: "Hair Salon",
  BARBER: "Barber",
  TUTOR: "Tutor",
  CONTENT_CREATOR: "Content Creator",
};

export function isMerchantType(value: string): value is MerchantType {
  return (MERCHANT_TYPES as readonly string[]).includes(value);
}

export function parseMerchantType(value: string): MerchantType | null {
  const trimmed = value.trim();
  return isMerchantType(trimmed) ? trimmed : null;
}

export function merchantTypeLabel(type: MerchantType): string {
  return MERCHANT_TYPE_LABELS[type];
}

/** @deprecated Prefer shop.features — kept for any leftover display helpers. */
export function isContentCreatorMerchant(type: MerchantType): boolean {
  return type === "CONTENT_CREATOR";
}

/** @deprecated Prefer shop.features.scheduling */
export function isSchedulingMerchant(type: MerchantType): boolean {
  return !isContentCreatorMerchant(type);
}

export const PLAN_INTERVALS = ["month", "year"] as const;
export type PlanInterval = (typeof PLAN_INTERVALS)[number];

export const PLAN_INTERVAL_LABELS: Record<PlanInterval, string> = {
  month: "per month",
  year: "per year",
};

export function isPlanInterval(value: string): value is PlanInterval {
  return (PLAN_INTERVALS as readonly string[]).includes(value);
}

export function parsePlanInterval(value: string): PlanInterval {
  return isPlanInterval(value) ? value : "month";
}
