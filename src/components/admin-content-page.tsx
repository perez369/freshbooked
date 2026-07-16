"use client";

import { useActionState, useState } from "react";
import {
  addContentBlock,
  updateContentBlock,
  deleteContentBlock,
  type ContentBlockFormState,
} from "@/app/actions/storefront";
import {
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
  badge,
} from "@/lib/ui-classes";

type ContentPlanOption = { id: string; name: string };

type ContentBlock = {
  id: string;
  kind: string;
  title: string | null;
  body: string;
  sortOrder: number;
  visible: boolean;
  requiredPlanId: string | null;
  requiredPlan: { name: string } | null;
};

const BLOCK_KINDS = [
  { value: "text", label: "Text" },
  { value: "notice", label: "Notice / Announcement" },
  { value: "hours", label: "Business hours" },
  { value: "policy", label: "Policy" },
];

function PlanAccessSelect(props: {
  plans: ContentPlanOption[];
  defaultValue?: string | null;
}) {
  const { plans, defaultValue } = props;
  if (plans.length === 0) return null;

  return (
    <label>
      <span className={labelUpper}>Required plan (optional)</span>
      <select name="requiredPlanId" defaultValue={defaultValue ?? ""} className={input}>
        <option value="">Free — visible to everyone</option>
        {plans.map((plan) => (
          <option key={plan.id} value={plan.id}>
            {plan.name} members only
          </option>
        ))}
      </select>
    </label>
  );
}

function BlockEditor(props: {
  block: ContentBlock;
  plans: ContentPlanOption[];
  isContentCreator: boolean;
  onDone: () => void;
}) {
  const { block, plans, isContentCreator, onDone } = props;
  const [updateState, updateAction, updatePending] = useActionState(
    async (prev: ContentBlockFormState, fd: FormData) => {
      const result = await updateContentBlock(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as ContentBlockFormState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    async (prev: ContentBlockFormState, fd: FormData) => {
      const result = await deleteContentBlock(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as ContentBlockFormState,
  );

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <form action={updateAction} className="space-y-3">
        <input type="hidden" name="id" value={block.id} />
        <div className="flex items-center justify-between gap-2">
          <span className={badge}>{BLOCK_KINDS.find((k) => k.value === block.kind)?.label ?? block.kind}</span>
        </div>
        <label>
          <span className={labelUpper}>Title (optional)</span>
          <input name="title" defaultValue={block.title ?? ""} className={input} />
        </label>
        <label>
          <span className={labelUpper}>Content</span>
          <textarea name="body" rows={4} defaultValue={block.body} required className={input} />
        </label>
        {isContentCreator ? (
          <PlanAccessSelect plans={plans} defaultValue={block.requiredPlanId} />
        ) : null}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="visible"
            value="true"
            defaultChecked={block.visible}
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
        <input type="hidden" name="id" value={block.id} />
        <button
          type="submit"
          disabled={deletePending}
          className="text-sm text-red-600 hover:underline dark:text-red-400"
        >
          Delete block
        </button>
        {deleteState.error ? (
          <span className="ml-2 text-sm text-red-600 dark:text-red-400">{deleteState.error}</span>
        ) : null}
      </form>
    </div>
  );
}

export function AdminContentPage(props: {
  blocks: ContentBlock[];
  plans: ContentPlanOption[];
  isContentCreator: boolean;
}) {
  const { blocks, plans, isContentCreator } = props;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addState, addAction, addPending] = useActionState(
    addContentBlock,
    {} as ContentBlockFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Content</h1>
        <p className={pageSubtitle}>
          {isContentCreator
            ? "Write posts and sections for your storefront. Lock content to a subscription plan, or leave it free for everyone."
            : "Write custom sections for your storefront. Add them to your page from Page layout."}
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Add content block</h2>
        <p className={cardText}>Each block becomes a section on your storefront.</p>
        <form
          action={addAction}
          className="mt-3 space-y-3"
          key={addState.ok ? "added" : "form"}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <label>
              <span className={labelUpper}>Type</span>
              <select name="kind" className={input} defaultValue="text">
                {BLOCK_KINDS.map((k) => (
                  <option key={k.value} value={k.value}>
                    {k.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span className={labelUpper}>Title (optional)</span>
              <input name="title" className={input} placeholder="About us" />
            </label>
          </div>
          <label>
            <span className={labelUpper}>Content</span>
            <textarea
              name="body"
              rows={4}
              required
              className={input}
              placeholder="Write your content here..."
            />
          </label>
          {isContentCreator ? <PlanAccessSelect plans={plans} /> : null}
          <button type="submit" disabled={addPending} className={btn}>
            {addPending ? "Adding…" : "Add block"}
          </button>
        </form>
        {addState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{addState.error}</p>
        ) : null}
        {addState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Content block added.</p>
        ) : null}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {blocks.length === 0
            ? "No content blocks yet"
            : `${blocks.length} block${blocks.length === 1 ? "" : "s"}`}
        </h2>
        <div className="space-y-3">
          {blocks.map((b) =>
            editingId === b.id ? (
              <BlockEditor
                key={b.id}
                block={b}
                plans={plans}
                isContentCreator={isContentCreator}
                onDone={() => setEditingId(null)}
              />
            ) : (
              <div
                key={b.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className={badge}>
                      {BLOCK_KINDS.find((k) => k.value === b.kind)?.label ?? b.kind}
                    </span>
                    {b.requiredPlan ? (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">
                        {b.requiredPlan.name} only
                      </span>
                    ) : null}
                    {!b.visible ? (
                      <span className="text-xs text-zinc-500 dark:text-zinc-400">Hidden</span>
                    ) : null}
                  </div>
                  {b.title ? (
                    <p className="mt-2 font-medium text-zinc-900 dark:text-zinc-50">{b.title}</p>
                  ) : null}
                  <p className="mt-1 line-clamp-3 whitespace-pre-wrap text-sm text-zinc-600 dark:text-zinc-400">
                    {b.body}
                  </p>
                </div>
                <button type="button" onClick={() => setEditingId(b.id)} className={btnSm}>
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
