export const SHOP_FEATURE_KEYS = [
  "scheduling",
  "memberships",
  "events",
  "payments",
] as const;

export type ShopFeatureKey = (typeof SHOP_FEATURE_KEYS)[number];

export type ShopFeatures = {
  scheduling: boolean;
  memberships: boolean;
  events: boolean;
  payments: boolean;
};

export const SHOP_FEATURE_LABELS: Record<ShopFeatureKey, string> = {
  scheduling: "Scheduling",
  memberships: "Memberships",
  events: "Events",
  payments: "Payments",
};

export type ShopFeatureFields = {
  featureScheduling: boolean;
  featureMemberships: boolean;
  featureEvents: boolean;
  featurePayments: boolean;
};

export function featuresFromShop(shop: ShopFeatureFields): ShopFeatures {
  return {
    scheduling: shop.featureScheduling,
    memberships: shop.featureMemberships,
    events: shop.featureEvents,
    payments: shop.featurePayments,
  };
}

/** Default flags for newly created shops when form omits checkboxes. */
export function defaultShopFeatures(): ShopFeatures {
  return {
    scheduling: true,
    memberships: false,
    events: false,
    payments: false,
  };
}

export function parseShopFeaturesFromFormData(formData: FormData): ShopFeatures {
  return {
    scheduling: formData.get("featureScheduling") === "on",
    memberships: formData.get("featureMemberships") === "on",
    events: formData.get("featureEvents") === "on",
    payments: formData.get("featurePayments") === "on",
  };
}

export function shopFeaturesToDb(features: ShopFeatures): ShopFeatureFields {
  return {
    featureScheduling: features.scheduling,
    featureMemberships: features.memberships,
    featureEvents: features.events,
    featurePayments: features.payments,
  };
}

export function enabledFeatureLabels(features: ShopFeatures): string[] {
  return SHOP_FEATURE_KEYS.filter((k) => features[k]).map((k) => SHOP_FEATURE_LABELS[k]);
}
