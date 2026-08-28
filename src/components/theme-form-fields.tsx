"use client";

import { labelUpper } from "@/lib/ui-classes";

export function ThemeTabs(props: {
  tabs: { id: string; label: string }[];
  active: string;
  onChange: (id: string) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 border-b border-zinc-200 pb-2 dark:border-zinc-800">
      {props.tabs.map((tab) => (
        <button
          key={tab.id}
          type="button"
          onClick={() => props.onChange(tab.id)}
          className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
            props.active === tab.id
              ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
              : "text-zinc-600 hover:bg-zinc-100 dark:text-zinc-400 dark:hover:bg-zinc-900"
          }`}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

export function ColorField(props: {
  label: string;
  value: string;
  fallback?: string;
  onChange: (value: string) => void;
}) {
  const display = props.value || props.fallback || "#ffffff";
  return (
    <label className="block">
      <span className={labelUpper}>{props.label}</span>
      <div className="mt-1 flex items-center gap-2">
        <input
          type="color"
          value={display.startsWith("#") ? display : "#ffffff"}
          onChange={(e) => props.onChange(e.target.value)}
          className="h-9 w-12 cursor-pointer rounded border border-zinc-300 bg-white p-0.5 dark:border-zinc-700"
        />
        <input
          type="text"
          value={props.value}
          placeholder={props.fallback}
          onChange={(e) => props.onChange(e.target.value)}
          className="min-w-0 flex-1 rounded-lg border border-zinc-300 bg-white px-2 py-1.5 font-mono text-xs dark:border-zinc-700 dark:bg-zinc-950"
        />
      </div>
    </label>
  );
}

export function SelectField<T extends string>(props: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <label className="block">
      <span className={labelUpper}>{props.label}</span>
      <select
        value={props.value}
        onChange={(e) => props.onChange(e.target.value as T)}
        className="mt-1 w-full rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-950"
      >
        {props.options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function ToggleField(props: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-zinc-200 px-3 py-2.5 dark:border-zinc-800">
      <span className="text-sm text-zinc-800 dark:text-zinc-200">{props.label}</span>
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(e) => props.onChange(e.target.checked)}
        className="h-4 w-4 rounded border-zinc-300 dark:border-zinc-700"
      />
    </label>
  );
}

export function RadioCards<T extends string>(props: {
  label: string;
  value: T;
  options: readonly { value: T; label: string; description?: string }[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset>
      <legend className={labelUpper}>{props.label}</legend>
      <div className="mt-2 grid gap-2">
        {props.options.map((o) => (
          <label
            key={o.value}
            className={`flex cursor-pointer items-start gap-3 rounded-xl border px-3 py-2.5 transition ${
              props.value === o.value
                ? "border-zinc-900 ring-1 ring-zinc-900 dark:border-zinc-100 dark:ring-zinc-100"
                : "border-zinc-200 hover:border-zinc-300 dark:border-zinc-800"
            }`}
          >
            <input
              type="radio"
              checked={props.value === o.value}
              onChange={() => props.onChange(o.value)}
              className="mt-1 h-4 w-4"
            />
            <span>
              <span className="block text-sm font-medium text-zinc-900 dark:text-zinc-50">
                {o.label}
              </span>
              {o.description ? (
                <span className="mt-0.5 block text-xs text-zinc-500 dark:text-zinc-400">
                  {o.description}
                </span>
              ) : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}
