/** Shopify-inspired block schema: defines merchant-facing inputs for a Liquid block. */

export const BLOCK_SETTING_TYPES = [
  "text",
  "textarea",
  "richtext",
  "number",
  "range",
  "checkbox",
  "select",
  "radio",
  "color",
  "image_picker",
  "url",
  "header",
  "paragraph",
] as const;

export type BlockSettingType = (typeof BLOCK_SETTING_TYPES)[number];

export type BlockSchemaSettingOption = {
  value: string;
  label: string;
};

export type BlockSchemaSetting = {
  type: BlockSettingType;
  id?: string;
  label?: string;
  default?: unknown;
  info?: string;
  placeholder?: string;
  min?: number;
  max?: number;
  step?: number;
  unit?: string;
  options?: BlockSchemaSettingOption[];
  content?: string;
};

export type BlockSchema = {
  name: string;
  /** liquid (default) | react — react keeps the built-in interactive renderer */
  renderer?: "liquid" | "react";
  tag?: string;
  class?: string;
  settings: BlockSchemaSetting[];
};

export function parseBlockSchema(raw: string): { schema?: BlockSchema; error?: string } {
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== "object") {
      return { error: "Schema must be a JSON object." };
    }
    const obj = parsed as Record<string, unknown>;
    const name = typeof obj.name === "string" && obj.name.trim() ? obj.name.trim() : "Untitled";
    const renderer =
      obj.renderer === "react" || obj.renderer === "liquid" ? obj.renderer : "liquid";
    const settingsRaw = Array.isArray(obj.settings) ? obj.settings : [];
    const settings: BlockSchemaSetting[] = [];

    for (const entry of settingsRaw) {
      if (!entry || typeof entry !== "object") continue;
      const s = entry as Record<string, unknown>;
      const type = String(s.type ?? "");
      if (!(BLOCK_SETTING_TYPES as readonly string[]).includes(type)) continue;

      const setting: BlockSchemaSetting = {
        type: type as BlockSettingType,
        id: typeof s.id === "string" ? s.id : undefined,
        label: typeof s.label === "string" ? s.label : undefined,
        default: s.default,
        info: typeof s.info === "string" ? s.info : undefined,
        placeholder: typeof s.placeholder === "string" ? s.placeholder : undefined,
        min: typeof s.min === "number" ? s.min : undefined,
        max: typeof s.max === "number" ? s.max : undefined,
        step: typeof s.step === "number" ? s.step : undefined,
        unit: typeof s.unit === "string" ? s.unit : undefined,
        content: typeof s.content === "string" ? s.content : undefined,
      };

      if (Array.isArray(s.options)) {
        setting.options = s.options
          .filter((o): o is Record<string, unknown> => !!o && typeof o === "object")
          .map((o) => ({
            value: String(o.value ?? ""),
            label: String(o.label ?? o.value ?? ""),
          }))
          .filter((o) => o.value);
      }

      settings.push(setting);
    }

    return {
      schema: {
        name,
        renderer,
        tag: typeof obj.tag === "string" ? obj.tag : undefined,
        class: typeof obj.class === "string" ? obj.class : undefined,
        settings,
      },
    };
  } catch {
    return { error: "Invalid JSON in schema file." };
  }
}

/** Merge schema defaults with saved merchant settings. */
export function resolveSectionSettings(
  schema: BlockSchema,
  saved: Record<string, unknown> | null | undefined,
): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const setting of schema.settings) {
    if (!setting.id) continue;
    if (setting.type === "header" || setting.type === "paragraph") continue;
    if (saved && Object.prototype.hasOwnProperty.call(saved, setting.id)) {
      out[setting.id] = saved[setting.id];
    } else if (setting.default !== undefined) {
      out[setting.id] = setting.default;
    } else if (setting.type === "checkbox") {
      out[setting.id] = false;
    } else {
      out[setting.id] = "";
    }
  }
  return out;
}

export function formatSchemaJson(schema: BlockSchema): string {
  return `${JSON.stringify(schema, null, 2)}\n`;
}
