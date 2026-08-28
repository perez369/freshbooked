"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { updateStorefrontBlockSettings } from "@/app/actions/storefront-layout";
import { MediaLibraryPicker } from "@/components/media-library-picker";
import type { BlockCodeDto } from "@/lib/storefront-block-code";
import {
  resolveSectionSettings,
  type BlockSchemaSetting,
} from "@/lib/storefront-block-schema";
import type { MediaAssetDto } from "@/lib/shop-media";
import { cardText, input, labelUpper } from "@/lib/ui-classes";

export function SchemaDrivenBlockSettings(props: {
  blockId?: string;
  blockCode: BlockCodeDto;
  settings: Record<string, unknown> | null;
  mediaAssets: MediaAssetDto[];
  onChange: (settings: Record<string, unknown>) => void;
  /** Custom persist (e.g. theme layout settings). Defaults to block settings update. */
  persist?: (settings: Record<string, unknown>) => Promise<void>;
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const schema = props.blockCode.schema;

  if (props.blockCode.schemaError || !schema) {
    return (
      <p className="text-sm text-red-600 dark:text-red-400">
        Invalid schema for {props.blockCode.handle}.schema
        {props.blockCode.schemaError ? `: ${props.blockCode.schemaError}` : ""}
        . Fix it in the Code editor.
      </p>
    );
  }

  const values = resolveSectionSettings(schema, props.settings);

  function save(next: Record<string, unknown>) {
    startTransition(async () => {
      if (props.persist) {
        await props.persist(next);
        props.onChange(next);
        router.refresh();
        return;
      }
      if (!props.blockId) return;
      const result = await updateStorefrontBlockSettings(props.blockId, next);
      if (result.ok) {
        props.onChange(next);
        router.refresh();
      }
    });
  }

  function patch(id: string, value: unknown) {
    save({ ...values, [id]: value });
  }

  return (
    <div className="space-y-4">
      <p className={cardText}>
        Settings from <code className="text-xs">{props.blockCode.handle}.schema</code>
        {schema.renderer === "react" ? " · interactive app block" : " · Liquid block"}
      </p>

      {schema.settings.map((setting, index) => (
        <SchemaField
          key={setting.id ?? `meta-${index}`}
          setting={setting}
          value={setting.id ? values[setting.id] : undefined}
          mediaAssets={props.mediaAssets}
          disabled={pending}
          onChange={(value) => {
            if (setting.id) patch(setting.id, value);
          }}
        />
      ))}

      {pending ? (
        <p className="text-xs text-zinc-500 dark:text-zinc-400">Saving…</p>
      ) : null}
    </div>
  );
}

function SchemaField(props: {
  setting: BlockSchemaSetting;
  value: unknown;
  mediaAssets: MediaAssetDto[];
  disabled?: boolean;
  onChange: (value: unknown) => void;
}) {
  const { setting } = props;

  if (setting.type === "header") {
    return (
      <p className="pt-1 text-xs font-semibold uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {setting.content || setting.label || "Settings"}
      </p>
    );
  }

  if (setting.type === "paragraph") {
    return (
      <p className="text-xs text-zinc-500 dark:text-zinc-400">
        {setting.content || setting.info || ""}
      </p>
    );
  }

  if (!setting.id) return null;

  const label = setting.label || setting.id;

  if (setting.type === "checkbox") {
    return (
      <label className="flex items-center gap-2">
        <input
          type="checkbox"
          className="h-4 w-4"
          checked={Boolean(props.value)}
          disabled={props.disabled}
          onChange={(e) => props.onChange(e.target.checked)}
        />
        <span className="text-sm text-zinc-800 dark:text-zinc-200">{label}</span>
      </label>
    );
  }

  if (setting.type === "image_picker") {
    return (
      <MediaLibraryPicker
        label={label}
        value={typeof props.value === "string" ? props.value : null}
        initialAssets={props.mediaAssets}
        onChange={(url) => props.onChange(url ?? "")}
      />
    );
  }

  if (setting.type === "select" || setting.type === "radio") {
    return (
      <label className="block">
        <span className={labelUpper}>{label}</span>
        <select
          className={input}
          value={String(props.value ?? "")}
          disabled={props.disabled}
          onChange={(e) => props.onChange(e.target.value)}
        >
          {(setting.options ?? []).map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
        {setting.info ? (
          <span className="mt-1 block text-xs text-zinc-500">{setting.info}</span>
        ) : null}
      </label>
    );
  }

  if (setting.type === "color") {
    const color = typeof props.value === "string" && props.value ? props.value : "#18181b";
    return (
      <label className="block">
        <span className={labelUpper}>{label}</span>
        <div className="mt-1 flex items-center gap-2">
          <input
            type="color"
            value={color}
            disabled={props.disabled}
            onChange={(e) => props.onChange(e.target.value)}
            className="h-10 w-12 cursor-pointer rounded border border-zinc-300 dark:border-zinc-700"
          />
          <input
            className={input}
            value={String(props.value ?? "")}
            disabled={props.disabled}
            onChange={(e) => props.onChange(e.target.value)}
            placeholder="#18181b"
          />
        </div>
      </label>
    );
  }

  if (setting.type === "range" || setting.type === "number") {
    const num = typeof props.value === "number" ? props.value : Number(props.value) || 0;
    return (
      <label className="block">
        <span className={labelUpper}>
          {label}
          {setting.unit ? ` (${setting.unit})` : ""}
        </span>
        <input
          type="range"
          className="mt-2 w-full"
          min={setting.min ?? 0}
          max={setting.max ?? 100}
          step={setting.step ?? 1}
          value={num}
          disabled={props.disabled}
          onChange={(e) => props.onChange(Number(e.target.value))}
        />
        <span className="mt-1 block text-xs text-zinc-500">{num}{setting.unit ?? ""}</span>
      </label>
    );
  }

  if (setting.type === "textarea" || setting.type === "richtext") {
    return (
      <label className="block">
        <span className={labelUpper}>{label}</span>
        <textarea
          className={input}
          rows={4}
          value={String(props.value ?? "")}
          disabled={props.disabled}
          placeholder={setting.placeholder}
          onChange={(e) => props.onChange(e.target.value)}
        />
        {setting.info ? (
          <span className="mt-1 block text-xs text-zinc-500">{setting.info}</span>
        ) : null}
      </label>
    );
  }

  return (
    <label className="block">
      <span className={labelUpper}>{label}</span>
      <input
        className={input}
        type={setting.type === "url" ? "url" : "text"}
        value={String(props.value ?? "")}
        disabled={props.disabled}
        placeholder={setting.placeholder}
        onChange={(e) => props.onChange(e.target.value)}
      />
      {setting.info ? (
        <span className="mt-1 block text-xs text-zinc-500">{setting.info}</span>
      ) : null}
    </label>
  );
}
