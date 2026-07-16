"use client";

import { useActionState, useState } from "react";
import {
  addContentPlan,
  deleteContentPlan,
  updateContentPlan,
  type ContentPlanFormState,
} from "@/app/actions/content-plans";
import { PLAN_INTERVAL_LABELS, type PlanInterval } from "@/lib/merchant-types";
import {
  badge,
  btn,
  btnSm,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type PlanRow = {
  id: string;
  name: string;
  description: string | null;
  features: string | null;
  priceCents: number;
  interval: string;
  active: boolean;
  sortOrder: number;
  _count: { contentBlocks: number };
};

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function formatPriceInput(cents: number) {
  return (cents / 100).toFixed(2);
}

function intervalLabel(interval: string) {
  return PLAN_INTERVAL_LABELS[interval as PlanInterval] ?? "per month";
}

function PlanEditor(props: { plan: PlanRow; onDone: () => void }) {
  const { plan, onDone } = props;
  const [updateState, updateAction, updatePending] = useActionState(
    async (prev: ContentPlanFormState, fd: FormData) => {
      const result = await updateContentPlan(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as ContentPlanFormState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    async (prev: ContentPlanFormState, fd: FormData) => {
      const result = await deleteContentPlan(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as ContentPlanFormState,
  );

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <form action={updateAction} className="space-y-3">
        <input type="hidden" name="id" value={plan.id} />
        <label>
          <span className={labelUpper}>Plan name</span>
          <input name="name" required defaultValue={plan.name} className={input} />
        </label>
        <label>
          <span className={labelUpper}>Description (optional)</span>
          <textarea
            name="description"
            rows={2}
            defaultValue={plan.description ?? ""}
            className={input}
            placeholder="Short summary shown on your storefront"
          />
        </label>
        <label>
          <span className={labelUpper}>What&apos;s included</span>
          <textarea
            name="features"
            rows={4}
            defaultValue={plan.features ?? ""}
            className={input}
            placeholder="One benefit per line&#10;Weekly video updates&#10;Exclusive posts"
          />
        </label>
        <div className="grid gap-3 sm:grid-cols-2">
          <label>
            <span className={labelUpper}>Price ($)</span>
            <input
              name="price"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={formatPriceInput(plan.priceCents)}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Billing</span>
            <select name="interval" defaultValue={plan.interval} className={input}>
              <option value="month">Monthly</option>
              <option value="year">Yearly</option>
            </select>
          </label>
        </div>
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="active"
            value="true"
            defaultChecked={plan.active}
            className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
          />
          <span className="text-sm text-zinc-700 dark:text-zinc-300">Visible on storefront</span>
        </label>
        <div className="flex gap-2">
          <button type="submit" disabled={updatePending} className={btnSm}>
            {updatePending ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={onDone} className={btnSm}>
            Cancel
          </button>
        </div>
        {updateState.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{updateState.error}</p>
        ) : null}
      </form>
      <form action={deleteAction} className="mt-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <input type="hidden" name="id" value={plan.id} />
        <button
          type="submit"
          disabled={deletePending}
          className="text-sm text-red-600 hover:underline dark:text-red-400"
        >
          Delete plan
        </button>
        {deleteState.error ? (
          <span className="ml-2 text-sm text-red-600 dark:text-red-400">{deleteState.error}</span>
        ) : null}
      </form>
    </div>
  );
}

export function AdminPlansPage(props: { plans: PlanRow[] }) {
  const { plans } = props;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addState, addAction, addPending] = useActionState(
    addContentPlan,
    {} as ContentPlanFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Subscription plans</h1>
        <p className={pageSubtitle}>
          Set tier prices and what each level includes. Add the Plans section to your storefront from
          Page layout.
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Add plan</h2>
        <p className={cardText}>
          Create tiers at different prices — for example Free, Supporter, and VIP.
        </p>
        <form
          action={addAction}
          className="mt-3 space-y-3"
          key={addState.ok ? "added" : "form"}
        >
          <label>
            <span className={labelUpper}>Plan name</span>
            <input name="name" required className={input} placeholder="Supporter" />
          </label>
          <label>
            <span className={labelUpper}>Description (optional)</span>
            <textarea
              name="description"
              rows={2}
              className={input}
              placeholder="Access to weekly updates and community posts"
            />
          </label>
          <label>
            <span className={labelUpper}>What&apos;s included</span>
            <textarea
              name="features"
              rows={4}
              className={input}
              placeholder="One benefit per line"
            />
          </label>
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className={labelUpper}>Price ($)</span>
              <input
                name="price"
                type="number"
                min={0}
                step="0.01"
                required
                defaultValue="9.99"
                className={input}
              />
            </label>
            <label>
              <span className={labelUpper}>Billing</span>
              <select name="interval" defaultValue="month" className={input}>
                <option value="month">Monthly</option>
                <option value="year">Yearly</option>
              </select>
            </label>
          </div>
          <button type="submit" disabled={addPending} className={btn}>
            {addPending ? "Adding…" : "Add plan"}
          </button>
        </form>
        {addState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{addState.error}</p>
        ) : null}
        {addState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Plan added.</p>
        ) : null}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {plans.length === 0
            ? "No plans yet"
            : `${plans.length} plan${plans.length === 1 ? "" : "s"}`}
        </h2>
        <div className="space-y-3">
          {plans.map((plan) =>
            editingId === plan.id ? (
              <PlanEditor key={plan.id} plan={plan} onDone={() => setEditingId(null)} />
            ) : (
              <div
                key={plan.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-50">{plan.name}</p>
                    <span className={badge}>
                      {formatPrice(plan.priceCents)} {intervalLabel(plan.interval)}
                    </span>
                    {!plan.active ? (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">Hidden</span>
                    ) : null}
                  </div>
                  {plan.description ? (
                    <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">{plan.description}</p>
                  ) : null}
                  {plan.features ? (
                    <ul className="mt-2 list-inside list-disc text-sm text-zinc-600 dark:text-zinc-400">
                      {plan.features.split("\n").filter(Boolean).map((line) => (
                        <li key={line}>{line}</li>
                      ))}
                    </ul>
                  ) : null}
                  {plan._count.contentBlocks > 0 ? (
                    <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-400">
                      {plan._count.contentBlocks} content block
                      {plan._count.contentBlocks === 1 ? "" : "s"} require this plan
                    </p>
                  ) : null}
                </div>
                <button type="button" onClick={() => setEditingId(plan.id)} className={btnSm}>
                  Edit
                </button>
              </div>
            ),
          )}
        </div>
      </section>
    </main>
  );
}
