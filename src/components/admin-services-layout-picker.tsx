"use client";

import { useActionState } from "react";
import {
  updateServicesLayout,
  type ServiceFormState,
} from "@/app/actions/services";
import {
  SERVICES_LAYOUT_DESCRIPTIONS,
  SERVICES_LAYOUT_LABELS,
  SERVICES_LAYOUTS,
  type ServicesLayout,
} from "@/lib/services-layout";
import { btn, card, cardText, cardTitle } from "@/lib/ui-classes";

function LayoutPreview(props: { layout: ServicesLayout }) {
  const { layout } = props;

  if (layout === "GRID") {
    return (
      <div className="mt-2 grid grid-cols-3 gap-1">
        {[0, 1, 2].map((i) => (
          <div key={i} className="overflow-hidden rounded border border-zinc-200 dark:border-zinc-700">
            <div className="aspect-[4/3] bg-zinc-200 dark:bg-zinc-700" />
            <div className="space-y-1 p-1">
              <div className="h-1 w-full rounded bg-zinc-300 dark:bg-zinc-600" />
              <div className="h-1 w-2/3 rounded bg-zinc-200 dark:bg-zinc-700" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  if (layout === "FULLWIDTH") {
    return (
      <div className="mt-2 space-y-1">
        {[0, 1].map((i) => (
          <div
            key={i}
            className={`flex items-center justify-between rounded border border-zinc-200 px-2 py-2 dark:border-zinc-700 ${
              i % 2 === 0 ? "bg-zinc-100 dark:bg-zinc-800" : "bg-white dark:bg-zinc-900"
            }`}
          >
            <div className="h-1.5 w-1/2 rounded bg-zinc-300 dark:bg-zinc-600" />
            <div className="h-1 w-1/4 rounded bg-zinc-200 dark:bg-zinc-700" />
          </div>
        ))}
      </div>
    );
  }

  return (
    <div className="mt-2 space-y-1">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="flex items-center justify-between rounded border border-zinc-200 px-2 py-1.5 dark:border-zinc-700"
        >
          <div className="h-1 w-1/3 rounded bg-zinc-300 dark:bg-zinc-600" />
          <div className="h-1 w-1/4 rounded bg-zinc-200 dark:bg-zinc-700" />
        </div>
      ))}
    </div>
  );
}

export function AdminServicesLayoutPicker(props: { layout: ServicesLayout }) {
  const { layout } = props;
  const [state, action, pending] = useActionState(
    updateServicesLayout,
    {} as ServiceFormState,
  );

  return (
    <section className={card}>
      <h2 className={cardTitle}>Storefront layout</h2>
      <p className={cardText}>
        Choose how the services section appears on your public booking page.
      </p>

      <form action={action} className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-3">
          {SERVICES_LAYOUTS.map((value) => (
            <label
              key={value}
              className={`cursor-pointer rounded-xl border p-3 transition-colors ${
                layout === value
                  ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                  : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
              }`}
            >
              <div className="flex items-start gap-2">
                <input
                  type="radio"
                  name="servicesLayout"
                  value={value}
                  defaultChecked={layout === value}
                  className="mt-0.5 h-4 w-4"
                />
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {SERVICES_LAYOUT_LABELS[value]}
                  </p>
                  <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                    {SERVICES_LAYOUT_DESCRIPTIONS[value]}
                  </p>
                </div>
              </div>
              <LayoutPreview layout={value} />
            </label>
          ))}
        </div>

        {state.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        {state.ok ? (
          <p className="text-sm text-green-700 dark:text-green-400">Layout saved.</p>
        ) : null}

        <button type="submit" disabled={pending} className={btn}>
          {pending ? "Saving…" : "Save layout"}
        </button>
      </form>
    </section>
  );
}
