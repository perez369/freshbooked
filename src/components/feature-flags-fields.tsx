import type { ShopFeatures } from "@/lib/shop-features";
import { SHOP_FEATURE_KEYS, SHOP_FEATURE_LABELS } from "@/lib/shop-features";
import { labelUpper } from "@/lib/ui-classes";

const HINTS: Record<(typeof SHOP_FEATURE_KEYS)[number], string> = {
  scheduling: "Schedule, staff, services, availability, and online booking",
  memberships: "Plans, subscriptions, and plan-gated content",
  events: "Calendar events for member feeds",
  payments: "Square payments and paid-plan checkout",
};

export function FeatureFlagsFields(props: { defaults?: Partial<ShopFeatures> }) {
  const d = {
    scheduling: props.defaults?.scheduling ?? true,
    memberships: props.defaults?.memberships ?? false,
    events: props.defaults?.events ?? false,
    payments: props.defaults?.payments ?? false,
  };

  return (
    <fieldset className="sm:col-span-2 space-y-3">
      <legend className={labelUpper}>Features</legend>
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        Platform-controlled capabilities for this account. Merchant type is a label only.
      </p>
      <div className="grid gap-2 sm:grid-cols-2">
        {SHOP_FEATURE_KEYS.map((key) => {
          const name =
            key === "scheduling"
              ? "featureScheduling"
              : key === "memberships"
                ? "featureMemberships"
                : key === "events"
                  ? "featureEvents"
                  : "featurePayments";
          return (
            <label
              key={key}
              className="flex cursor-pointer gap-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800"
            >
              <input
                type="checkbox"
                name={name}
                defaultChecked={d[key]}
                className="mt-1 h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
              />
              <span>
                <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-50">
                  {SHOP_FEATURE_LABELS[key]}
                </span>
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  {HINTS[key]}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
