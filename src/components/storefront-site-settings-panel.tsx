"use client";

import { useActionState } from "react";
import {
  updateStorefrontSettings,
  type StorefrontFormState,
} from "@/app/actions/storefront";
import { STOREFRONT_ACCENT_COLORS } from "@/lib/storefront-theme";
import { btn, cardText, input, labelUpper } from "@/lib/ui-classes";

export function StorefrontSiteSettingsPanel(props: {
  accentColor: string | null;
}) {
  const { accentColor } = props;
  const [state, action, pending] = useActionState(
    updateStorefrontSettings,
    {} as StorefrontFormState,
  );

  return (
    <div className="space-y-4">
      <p className={cardText}>
        These settings apply across your whole storefront — header, buttons, and highlights.
      </p>
      <form action={action} className="space-y-4">
        <fieldset>
          <legend className={labelUpper}>Accent color</legend>
          <div className="mt-2 grid gap-2">
            {STOREFRONT_ACCENT_COLORS.map((c) => (
              <label
                key={c.value || "default"}
                className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${
                  (accentColor ?? "") === c.value
                    ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                }`}
              >
                <input
                  type="radio"
                  name="accentColor"
                  value={c.value}
                  defaultChecked={(accentColor ?? "") === c.value}
                  className="h-4 w-4"
                />
                {c.value ? (
                  <span
                    className="inline-block h-5 w-5 shrink-0 rounded-full border border-zinc-300 dark:border-zinc-600"
                    style={{ backgroundColor: c.value }}
                  />
                ) : (
                  <span className="inline-block h-5 w-5 shrink-0 rounded-full border border-zinc-300 bg-zinc-100 dark:border-zinc-600 dark:bg-zinc-800" />
                )}
                <span className="text-sm text-zinc-800 dark:text-zinc-200">{c.label}</span>
              </label>
            ))}
          </div>
        </fieldset>

        {state.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        {state.ok ? (
          <p className="text-sm text-green-700 dark:text-green-400">Saved.</p>
        ) : null}

        <button type="submit" disabled={pending} className={btn}>
          {pending ? "Saving…" : "Save site settings"}
        </button>
      </form>
    </div>
  );
}
