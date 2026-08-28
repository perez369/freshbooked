"use client";

import { useActionState } from "react";
import {
  deleteContentBlock,
  updateContentBlock,
  type ContentBlockFormState,
} from "@/app/actions/storefront";
import { SchemaDrivenBlockSettings } from "@/components/schema-driven-block-settings";
import { SectionDesignPanel } from "@/components/section-design-panel";
import { CONTENT_BLOCK_KINDS, contentBlockKindLabel } from "@/lib/content-block-kinds";
import type { BlockCodeDto } from "@/lib/storefront-block-code";
import type { StorefrontBlockType, StorefrontLayoutItem } from "@/lib/storefront-blocks";
import type { MediaAssetDto } from "@/lib/shop-media";
import type { ServicesLayout } from "@/lib/services-layout";
import { badge, btn, cardText, input, labelUpper } from "@/lib/ui-classes";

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
  mediaAssets: MediaAssetDto[];
  blockCodes: BlockCodeDto[];
  onBlockSettingsChange: (blockId: string, settings: Record<string, unknown>) => void;
  onContentDeleted: () => void;
}) {
  const {
    block,
    contentBlocks,
    plans,
    isContentCreator,
    mediaAssets,
    blockCodes,
    onBlockSettingsChange,
    onContentDeleted,
  } = props;

  if (block.blockType === "content" && block.contentBlockId) {
    const content = contentBlocks[block.contentBlockId];
    if (!content) {
      return <p className={cardText}>Content block not found.</p>;
    }
    return (
      <>
        <ContentBlockEditor
          content={content}
          plans={plans}
          isContentCreator={isContentCreator}
          onDeleted={onContentDeleted}
        />
        <SectionDesignPanel
          blockId={block.id}
          blockType={block.blockType as StorefrontBlockType}
          settings={block.settings}
          mediaAssets={mediaAssets}
          onChange={(settings) => onBlockSettingsChange(block.id, settings)}
        />
      </>
    );
  }

  const blockCode = blockCodes.find((c) => c.handle === block.blockType) ?? null;

  if (blockCode) {
    return (
      <div className="space-y-4">
        {block.blockType === "staff" ? (
          <p className={cardText}>
            Team members are managed under{" "}
            <a href="/admin/staff" className="font-medium underline">
              Team
            </a>
            . Heading and layout come from the schema.
          </p>
        ) : null}
        {block.blockType === "plans" ? (
          <p className={cardText}>
            Plans are managed under{" "}
            <a href="/admin/plans" className="font-medium underline">
              Plans
            </a>
            . Section copy comes from the schema.
          </p>
        ) : null}
        {block.blockType === "services" ? (
          <p className={cardText}>
            Services are managed under{" "}
            <a href="/admin/services" className="font-medium underline">
              Services
            </a>
            . Heading and layout come from the schema.
          </p>
        ) : null}
        <SchemaDrivenBlockSettings
          blockId={block.id}
          blockCode={blockCode}
          settings={block.settings}
          mediaAssets={mediaAssets}
          onChange={(settings) => onBlockSettingsChange(block.id, settings)}
        />
      </div>
    );
  }

  return (
    <p className={cardText}>
      No Liquid/schema files for <code className="text-xs">{block.blockType}</code>. Create{" "}
      {block.blockType}.liquid and {block.blockType}.schema in the Code editor.
    </p>
  );
}
