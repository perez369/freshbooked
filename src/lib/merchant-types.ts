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
