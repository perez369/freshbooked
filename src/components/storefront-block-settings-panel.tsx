"use client";

import { useActionState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteContentBlock,
  updateContentBlock,
  updateStorefrontBlockCopy,
  type ContentBlockFormState,
  type StorefrontFormState,
} from "@/app/actions/storefront";
import { updateStorefrontBlockSettings } from "@/app/actions/storefront-layout";
import { updateServicesLayout, type ServiceFormState } from "@/app/actions/services";
import { CONTENT_BLOCK_KINDS, contentBlockKindLabel } from "@/lib/content-block-kinds";
import type { StorefrontLayoutItem } from "@/lib/storefront-blocks";
import {
  bookingBlockSettings,
  parseBookingBlockStyle,
  type BookingBlockStyle,
} from "@/lib/storefront-block-settings";
import {
  SERVICES_LAYOUT_DESCRIPTIONS,
  SERVICES_LAYOUT_LABELS,
  SERVICES_LAYOUTS,
  type ServicesLayout,
} from "@/lib/services-layout";
import { badge, btn, btnSm, cardText, cardTitle, input, labelUpper } from "@/lib/ui-classes";

export type ShopBlockCopySettings = {
  tagline: string | null;
  accentColor: string | null;
  heroHeadline: string | null;
  heroSubtext: string | null;
  aboutText: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine: string | null;
  calendarBlockHeadline: string | null;
  calendarBlockBody: string | null;
  calendarPageHeadline: string | null;
  calendarPageBody: string | null;
  servicesLayout: ServicesLayout;
};

export type LayoutContentBlock = {
  id: string;
  kind: string;
  title: string | null;
  body: string;
  visible: boolean;
  requiredPlanId: string | null;
};

type ContentPlanOption = { id: string; name: string };

function CopyForm(props: {
  blockType: string;
  children: React.ReactNode;
}) {
  const [state, action, pending] = useActionState(
    updateStorefrontBlockCopy.bind(null, props.blockType),
    {} as StorefrontFormState,
  );

  return (
    <form action={action} className="space-y-3">
      {props.children}
      {state.error ? (
        <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
      ) : null}
      {state.ok ? (
        <p className="text-sm text-green-700 dark:text-green-400">Saved.</p>
      ) : null}
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Saving…" : "Save"}
      </button>
    </form>
  );
}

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

function ContentBlockEditor(props: {
  content: LayoutContentBlock;
  plans: ContentPlanOption[];
  isContentCreator: boolean;
  onDeleted: () => void;
}) {
  const { content, plans, isContentCreator, onDeleted } = props;

  const [updateState, updateAction, updatePending] = useActionState(
    updateContentBlock,
    {} as ContentBlockFormState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    async (prev: ContentBlockFormState, fd: FormData) => {
      const result = await deleteContentBlock(prev, fd);
      if (result.ok) onDeleted();
      return result;
    },
    {} as ContentBlockFormState,
  );

  return (
    <div className="space-y-3">
      <span className={badge}>{contentBlockKindLabel(content.kind)}</span>
      <form action={updateAction} className="space-y-3">
        <input type="hidden" name="id" value={content.id} />
        <label>
          <span className={labelUpper}>Type</span>
          <select name="kind" defaultValue={content.kind} className={input}>
            {CONTENT_BLOCK_KINDS.map((k) => (
              <option key={k.value} value={k.value}>
                {k.label}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className={labelUpper}>Title (optional)</span>
          <input name="title" defaultValue={content.title ?? ""} className={input} />
        </label>
        <label>
          <span className={labelUpper}>Content</span>
          <textarea name="body" rows={5} defaultValue={content.body} required className={input} />
        </label>
        {isContentCreator ? (
          <PlanAccessSelect plans={plans} defaultValue={content.requiredPlanId} />
        ) : null}
        <label className="flex items-center gap-2">
          <input
            type="checkbox"
            name="visible"
            value="true"
            defaultChecked={content.visible}
            className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
          />
          <span className="text-sm text-zinc-700 dark:text-zinc-300">Visible on storefront</span>
        </label>
        {updateState.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{updateState.error}</p>
        ) : null}
        {updateState.ok ? (
          <p className="text-sm text-green-700 dark:text-green-400">Saved.</p>
        ) : null}
        <button type="submit" disabled={updatePending} className={btn}>
          {updatePending ? "Saving…" : "Save"}
        </button>
      </form>
      <form action={deleteAction} className="border-t border-zinc-200 pt-3 dark:border-zinc-800">
        <input type="hidden" name="id" value={content.id} />
        <button
          type="submit"
          disabled={deletePending}
          className="text-sm text-red-600 hover:underline dark:text-red-400"
        >
          Delete content block
        </button>
        {deleteState.error ? (
          <p className="mt-1 text-sm text-red-600 dark:text-red-400">{deleteState.error}</p>
        ) : null}
      </form>
    </div>
  );
}

export function StorefrontBlockSettingsPanel(props: {
  block: StorefrontLayoutItem;
  shopSettings: ShopBlockCopySettings;
  contentBlocks: Record<string, LayoutContentBlock>;
  plans: ContentPlanOption[];
  isContentCreator: boolean;
  onBlockSettingsChange: (blockId: string, settings: Record<string, unknown>) => void;
  onContentDeleted: () => void;
}) {
  const {
    block,
    shopSettings,
    contentBlocks,
    plans,
    isContentCreator,
    onBlockSettingsChange,
    onContentDeleted,
  } = props;
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [layoutState, layoutAction, layoutPending] = useActionState(
    updateServicesLayout,
    {} as ServiceFormState,
  );

  const bookingStyle = parseBookingBlockStyle(block.settings);

  function saveBookingStyle(style: BookingBlockStyle) {
    startTransition(async () => {
      const result = await updateStorefrontBlockSettings(
        block.id,
        bookingBlockSettings(style),
      );
      if (result.ok) {
        onBlockSettingsChange(block.id, bookingBlockSettings(style));
        router.refresh();
      }
    });
  }

  if (block.blockType === "content" && block.contentBlockId) {
    const content = contentBlocks[block.contentBlockId];
    if (!content) {
      return <p className={cardText}>Content block not found.</p>;
    }
    return (
      <ContentBlockEditor
        content={content}
        plans={plans}
        isContentCreator={isContentCreator}
        onDeleted={onContentDeleted}
      />
    );
  }

  if (block.blockType === "plans") {
    return (
      <p className={cardText}>
        Membership plans are managed under{" "}
        <a href="/admin/plans" className="font-medium underline">
          Plans
        </a>
        .
      </p>
    );
  }

  if (block.blockType === "staff") {
    return (
      <p className={cardText}>
        Staff profiles are managed under{" "}
        <a href="/admin/staff" className="font-medium underline">
          Team
        </a>
        .
      </p>
    );
  }

  return (
    <div className="space-y-3">
      {block.blockType === "hero" ? (
        <CopyForm blockType="hero">
          <label>
            <span className={labelUpper}>Headline</span>
            <input
              name="heroHeadline"
              defaultValue={shopSettings.heroHeadline ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Subtext</span>
            <input
              name="heroSubtext"
              defaultValue={shopSettings.heroSubtext ?? ""}
              className={input}
            />
          </label>
        </CopyForm>
      ) : null}

      {block.blockType === "about" ? (
        <CopyForm blockType="about">
          <label>
            <span className={labelUpper}>About text</span>
            <textarea
              name="aboutText"
              rows={4}
              defaultValue={shopSettings.aboutText ?? ""}
              className={input}
            />
          </label>
        </CopyForm>
      ) : null}

      {block.blockType === "contact" ? (
        <CopyForm blockType="contact">
          <label>
            <span className={labelUpper}>Email</span>
            <input
              name="contactEmail"
              type="email"
              defaultValue={shopSettings.contactEmail ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Phone</span>
            <input
              name="contactPhone"
              type="tel"
              defaultValue={shopSettings.contactPhone ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Address</span>
            <input
              name="addressLine"
              defaultValue={shopSettings.addressLine ?? ""}
              className={input}
            />
          </label>
        </CopyForm>
      ) : null}

      {block.blockType === "calendar_subscribe" ? (
        <CopyForm blockType="calendar_subscribe">
          <label>
            <span className={labelUpper}>Block headline</span>
            <input
              name="calendarBlockHeadline"
              defaultValue={shopSettings.calendarBlockHeadline ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Block text</span>
            <textarea
              name="calendarBlockBody"
              rows={3}
              defaultValue={shopSettings.calendarBlockBody ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Follow page headline</span>
            <input
              name="calendarPageHeadline"
              defaultValue={shopSettings.calendarPageHeadline ?? ""}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Follow page text</span>
            <textarea
              name="calendarPageBody"
              rows={4}
              defaultValue={shopSettings.calendarPageBody ?? ""}
              className={input}
            />
          </label>
        </CopyForm>
      ) : null}

      {block.blockType === "booking" ? (
        <div className="space-y-2">
          <p className={labelUpper}>Booking style</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {(
              [
                { id: "form" as const, label: "All-in-one form" },
                { id: "wizard" as const, label: "Step-by-step" },
              ] as const
            ).map((option) => (
              <button
                key={option.id}
                type="button"
                disabled={pending}
                onClick={() => saveBookingStyle(option.id)}
                className={`rounded-xl border px-3 py-2 text-left text-sm transition ${
                  bookingStyle === option.id
                    ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                    : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800 dark:hover:border-zinc-700"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          {pending ? (
            <p className="text-xs text-zinc-500 dark:text-zinc-400">Saving…</p>
          ) : null}
        </div>
      ) : null}

      {block.blockType === "services" ? (
        <form action={layoutAction} className="space-y-3">
          <p className={labelUpper}>Services layout</p>
          <div className="grid gap-2">
            {SERVICES_LAYOUTS.map((value) => (
              <label
                key={value}
                className={`flex cursor-pointer items-start gap-2 rounded-xl border p-3 ${
                  shopSettings.servicesLayout === value
                    ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                    : "border-zinc-200 dark:border-zinc-800"
                }`}
              >
                <input
                  type="radio"
                  name="servicesLayout"
                  value={value}
                  defaultChecked={shopSettings.servicesLayout === value}
                  className="mt-0.5"
                />
                <span>
                  <span className="text-sm font-medium text-zinc-900 dark:text-zinc-50">
                    {SERVICES_LAYOUT_LABELS[value]}
                  </span>
                  <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                    {SERVICES_LAYOUT_DESCRIPTIONS[value]}
                  </span>
                </span>
              </label>
            ))}
          </div>
          {layoutState.error ? (
            <p className="text-sm text-red-600 dark:text-red-400">{layoutState.error}</p>
          ) : null}
          {layoutState.ok ? (
            <p className="text-sm text-green-700 dark:text-green-400">Saved.</p>
          ) : null}
          <button type="submit" disabled={layoutPending} className={btn}>
            {layoutPending ? "Saving…" : "Save"}
          </button>
        </form>
      ) : null}
    </div>
  );
}
