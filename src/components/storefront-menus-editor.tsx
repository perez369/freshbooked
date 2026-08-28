"use client";

import { useActionState, useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  addMenuItem,
  deleteMenuItem,
  type MenuFormState,
  saveMenuItemOrder,
  updateMenuItem,
} from "@/app/actions/menus";
import { SelectField } from "@/components/theme-form-fields";
import {
  FOOTER_MENU_HANDLE,
  MAIN_MENU_HANDLE,
  MENU_LINK_TYPES,
  pageLinkOptions,
  sectionLinkOptions,
  type MenuDto,
  type MenuItemDto,
  type MenuLinkType,
} from "@/lib/storefront-menus";
import { btn, btnSm, cardText, input, labelUpper } from "@/lib/ui-classes";

function flattenTopLevel(items: MenuItemDto[]): MenuItemDto[] {
  return items.filter((i) => !i.parentId);
}

function LinkValueField(props: {
  linkType: MenuLinkType;
  value: string;
  onChange: (value: string) => void;
  pages: Array<{ slug: string; title: string; visible: boolean }>;
}) {
  if (props.linkType === "page") {
    const options = pageLinkOptions(props.pages);
    if (options.length === 0) {
      return (
        <p className={cardText}>
          No visible pages yet. Create one under Admin → Storefront → Pages.
        </p>
      );
    }
    return (
      <SelectField
        label="Page"
        value={props.value || options[0]?.value || ""}
        options={options}
        onChange={props.onChange}
      />
    );
  }
  if (props.linkType === "section") {
    return (
      <SelectField
        label="Section"
        value={props.value || "hero"}
        options={sectionLinkOptions()}
        onChange={props.onChange}
      />
    );
  }
  if (props.linkType === "custom") {
    return (
      <label className="block">
        <span className={labelUpper}>URL or path</span>
        <input
          className={input}
          value={props.value}
          onChange={(e) => props.onChange(e.target.value)}
          placeholder="/about or https://example.com"
        />
      </label>
    );
  }
  return null;
}

function MenuItemEditor(props: {
  item: MenuItemDto;
  parentOptions: MenuItemDto[];
  pages: Array<{ slug: string; title: string; visible: boolean }>;
  onSaved: () => void;
}) {
  const router = useRouter();
  const [linkType, setLinkType] = useState<MenuLinkType>(props.item.linkType);
  const [linkValue, setLinkValue] = useState(props.item.linkValue ?? "");
  const [state, action, pending] = useActionState(
    updateMenuItem.bind(null, props.item.id),
    {} as MenuFormState,
  );
  const [deletePending, startDelete] = useTransition();

  useEffect(() => {
    if (state.ok) {
      props.onSaved();
      router.refresh();
    }
  }, [state.ok, props, router]);

  return (
    <form action={action} className="space-y-3 rounded-xl border border-zinc-200 p-3 dark:border-zinc-800">
      <label>
        <span className={labelUpper}>Label</span>
        <input name="label" defaultValue={props.item.label} className={input} required />
      </label>
      <SelectField
        label="Link type"
        value={linkType}
        options={MENU_LINK_TYPES.map((t) => ({ value: t.value, label: t.label }))}
        onChange={(v) => setLinkType(v)}
      />
      <input type="hidden" name="linkType" value={linkType} />
      {MENU_LINK_TYPES.find((t) => t.value === linkType)?.needsValue ? (
        <>
          <LinkValueField
            linkType={linkType}
            value={linkValue}
            onChange={setLinkValue}
            pages={props.pages}
          />
          <input type="hidden" name="linkValue" value={linkValue} />
        </>
      ) : (
        <input type="hidden" name="linkValue" value="" />
      )}
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          name="openInNewTab"
          defaultChecked={props.item.openInNewTab}
          className="h-4 w-4"
        />
        Open in new tab
      </label>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      {state.ok ? <p className="text-sm text-green-700">Saved.</p> : null}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={pending} className={btnSm}>
          {pending ? "Saving…" : "Save item"}
        </button>
        <button
          type="button"
          disabled={deletePending}
          className="text-sm text-red-600 hover:underline"
          onClick={() =>
            startDelete(async () => {
              await deleteMenuItem(props.item.id);
              props.onSaved();
              router.refresh();
            })
          }
        >
          Delete
        </button>
      </div>
    </form>
  );
}

function AddMenuItemForm(props: {
  menuId: string;
  parentOptions: MenuItemDto[];
  pages: Array<{ slug: string; title: string; visible: boolean }>;
  onAdded: () => void;
}) {
  const router = useRouter();
  const [linkType, setLinkType] = useState<MenuLinkType>("custom");
  const [linkValue, setLinkValue] = useState("");
  const [state, action, pending] = useActionState(
    addMenuItem.bind(null, props.menuId),
    {} as MenuFormState,
  );

  useEffect(() => {
    if (state.ok) {
      props.onAdded();
      router.refresh();
    }
  }, [state.ok, props, router]);

  return (
    <form action={action} className="space-y-3 rounded-xl border border-dashed border-zinc-300 p-3 dark:border-zinc-700">
      <p className="text-sm font-medium text-zinc-900 dark:text-zinc-50">Add menu item</p>
      <label>
        <span className={labelUpper}>Label</span>
        <input name="label" className={input} required placeholder="Services" />
      </label>
      <SelectField
        label="Link type"
        value={linkType}
        options={MENU_LINK_TYPES.map((t) => ({ value: t.value, label: t.label }))}
        onChange={setLinkType}
      />
      <input type="hidden" name="linkType" value={linkType} />
      {MENU_LINK_TYPES.find((t) => t.value === linkType)?.needsValue ? (
        <>
          <LinkValueField
            linkType={linkType}
            value={linkValue}
            onChange={setLinkValue}
            pages={props.pages}
          />
          <input type="hidden" name="linkValue" value={linkValue} />
        </>
      ) : (
        <input type="hidden" name="linkValue" value="" />
      )}
      {props.parentOptions.length > 0 ? (
        <label className="block">
          <span className={labelUpper}>Nest under (optional)</span>
          <select name="parentId" className={input} defaultValue="">
            <option value="">Top level</option>
            {props.parentOptions.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <input type="hidden" name="parentId" value="" />
      )}
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" name="openInNewTab" className="h-4 w-4" />
        Open in new tab
      </label>
      {state.error ? <p className="text-sm text-red-600">{state.error}</p> : null}
      <button type="submit" disabled={pending} className={btn}>
        {pending ? "Adding…" : "Add item"}
      </button>
    </form>
  );
}

export function StorefrontMenusEditor(props: {
  menus: MenuDto[];
  pages: Array<{ slug: string; title: string; visible: boolean }>;
}) {
  const router = useRouter();
  const [selectedHandle, setSelectedHandle] = useState(
    props.menus[0]?.handle ?? MAIN_MENU_HANDLE,
  );
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const menu =
    props.menus.find((m) => m.handle === selectedHandle) ?? props.menus[0] ?? null;
  const topLevel = menu ? flattenTopLevel(menu.items) : [];

  function moveItem(index: number, direction: -1 | 1) {
    if (!menu) return;
    const next = [...topLevel];
    const target = index + direction;
    if (target < 0 || target >= next.length) return;
    [next[index], next[target]] = [next[target], next[index]];
    startTransition(async () => {
      await saveMenuItemOrder(
        menu.id,
        next.map((i) => i.id),
      );
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <p className={cardText}>
        Build navigation menus like Shopify. Assign menus to the header and footer in{" "}
        <span className="font-medium">Theme settings → Branding</span>.
      </p>

      <div className="flex flex-wrap gap-2">
        {[MAIN_MENU_HANDLE, FOOTER_MENU_HANDLE].map((handle) => {
          const m = props.menus.find((x) => x.handle === handle);
          if (!m) return null;
          return (
            <button
              key={handle}
              type="button"
              onClick={() => {
                setSelectedHandle(handle);
                setEditingId(null);
              }}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                selectedHandle === handle
                  ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-900"
                  : "border-zinc-200 dark:border-zinc-800"
              }`}
            >
              {m.title}
            </button>
          );
        })}
      </div>

      {!menu ? (
        <p className={cardText}>No menus yet. Refresh the page to seed defaults.</p>
      ) : (
        <>
          <ul className="space-y-2">
            {topLevel.map((item, index) => (
              <li
                key={item.id}
                className="rounded-xl border border-zinc-200 bg-zinc-50/80 dark:border-zinc-800 dark:bg-zinc-900/40"
              >
                <div className="flex items-center gap-2 px-3 py-2">
                  <div className="flex flex-col gap-0.5">
                    <button
                      type="button"
                      disabled={isPending || index === 0}
                      onClick={() => moveItem(index, -1)}
                      className="text-xs text-zinc-500 hover:text-zinc-800"
                    >
                      ↑
                    </button>
                    <button
                      type="button"
                      disabled={isPending || index === topLevel.length - 1}
                      onClick={() => moveItem(index, 1)}
                      className="text-xs text-zinc-500 hover:text-zinc-800"
                    >
                      ↓
                    </button>
                  </div>
                  <button
                    type="button"
                    className="min-w-0 flex-1 text-left"
                    onClick={() => setEditingId(editingId === item.id ? null : item.id)}
                  >
                    <span className="block text-sm font-medium">{item.label}</span>
                    <span className="block text-xs text-zinc-500">
                      {item.linkType}
                      {item.linkValue ? ` · ${item.linkValue}` : ""}
                      {item.children.length > 0
                        ? ` · ${item.children.length} submenu item(s)`
                        : ""}
                    </span>
                  </button>
                </div>
                {item.children.length > 0 ? (
                  <ul className="border-t border-zinc-200 px-8 py-2 dark:border-zinc-800">
                    {item.children.map((child) => (
                      <li key={child.id} className="text-sm text-zinc-600 dark:text-zinc-400">
                        ↳ {child.label}
                      </li>
                    ))}
                  </ul>
                ) : null}
                {editingId === item.id ? (
                  <div className="border-t border-zinc-200 p-3 dark:border-zinc-800">
                    <MenuItemEditor
                      item={item}
                      parentOptions={topLevel}
                      pages={props.pages}
                      onSaved={() => setEditingId(null)}
                    />
                  </div>
                ) : null}
              </li>
            ))}
          </ul>

          <AddMenuItemForm
            menuId={menu.id}
            parentOptions={topLevel}
            pages={props.pages}
            onAdded={() => {}}
          />
        </>
      )}
    </div>
  );
}
