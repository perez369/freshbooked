"use client";

import Link from "next/link";
import type { MenuDto, MenuItemDto, LayoutBlockRef } from "@/lib/storefront-menus";
import { resolveMenuItemHref } from "@/lib/storefront-menus";

function NavLink(props: {
  item: MenuItemDto;
  layoutBlocks: LayoutBlockRef[];
  className?: string;
  onNavigate?: () => void;
}) {
  const href = resolveMenuItemHref(props.item, props.layoutBlocks);
  const external = href.startsWith("http");
  const className = props.className ?? "sf-nav-link";

  if (external || props.item.openInNewTab) {
    return (
      <a
        href={href}
        className={className}
        target="_blank"
        rel="noopener noreferrer"
        onClick={props.onNavigate}
      >
        {props.item.label}
      </a>
    );
  }

  return (
    <Link href={href} className={className} onClick={props.onNavigate}>
      {props.item.label}
    </Link>
  );
}

function NavItems(props: {
  items: MenuItemDto[];
  layoutBlocks: LayoutBlockRef[];
  className?: string;
  submenu?: boolean;
  onNavigate?: () => void;
}) {
  return (
    <ul
      className={
        props.submenu
          ? "absolute left-0 top-full z-30 hidden min-w-[10rem] rounded-[var(--sf-radius-sm)] border border-[color:var(--sf-border)] bg-[color:var(--sf-surface)] py-1 shadow-lg group-hover:block group-focus-within:block"
          : "flex flex-wrap items-center gap-1 sm:gap-3"
      }
    >
      {props.items.map((item) => (
        <li
          key={item.id}
          className={props.submenu ? "block" : "relative group"}
        >
          <NavLink
            item={item}
            layoutBlocks={props.layoutBlocks}
            className={
              props.submenu
                ? "block px-3 py-2 text-sm hover:bg-[color:var(--sf-bg)]"
                : props.className
            }
            onNavigate={props.onNavigate}
          />
          {item.children.length > 0 && !props.submenu ? (
            <NavItems
              items={item.children}
              layoutBlocks={props.layoutBlocks}
              submenu
              onNavigate={props.onNavigate}
            />
          ) : null}
        </li>
      ))}
    </ul>
  );
}

export function StorefrontNavMenu(props: {
  menu: MenuDto | null;
  layoutBlocks: LayoutBlockRef[];
  className?: string;
  /** Mobile drawer mode */
  vertical?: boolean;
  onNavigate?: () => void;
}) {
  if (!props.menu || props.menu.items.length === 0) return null;

  if (props.vertical) {
    return (
      <nav className={props.className}>
        <ul className="flex flex-col gap-1">
          {props.menu.items.map((item) => (
            <li key={item.id}>
              <NavLink
                item={item}
                layoutBlocks={props.layoutBlocks}
                className="block rounded-lg px-2 py-2 text-sm font-medium hover:bg-[color:var(--sf-surface)]"
                onNavigate={props.onNavigate}
              />
              {item.children.length > 0 ? (
                <ul className="ml-3 mt-1 space-y-1 border-l border-[color:var(--sf-border)] pl-3">
                  {item.children.map((child) => (
                    <li key={child.id}>
                      <NavLink
                        item={child}
                        layoutBlocks={props.layoutBlocks}
                        className="block py-1 text-sm text-[color:var(--sf-text-muted)] hover:text-[color:var(--sf-text)]"
                        onNavigate={props.onNavigate}
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    );
  }

  return (
    <nav className={props.className} aria-label={props.menu.title}>
      <NavItems
        items={props.menu.items}
        layoutBlocks={props.layoutBlocks}
        className={
          props.className ??
          "rounded-lg px-2 py-1.5 text-sm font-medium text-[color:var(--sf-text)] transition hover:bg-[color:var(--sf-surface)]"
        }
        onNavigate={props.onNavigate}
      />
    </nav>
  );
}

export function StorefrontFooterMenu(props: {
  menu: MenuDto | null;
  layoutBlocks: LayoutBlockRef[];
}) {
  if (!props.menu || props.menu.items.length === 0) return null;

  return (
    <footer className="sf-footer mt-4 border-t border-[color:var(--sf-border)] pt-6">
      <nav aria-label={props.menu.title}>
        <ul className="flex flex-wrap gap-x-4 gap-y-2">
          {props.menu.items.map((item) => (
            <li key={item.id}>
              <NavLink
                item={item}
                layoutBlocks={props.layoutBlocks}
                className="text-sm text-[color:var(--sf-text-muted)] underline-offset-2 hover:text-[color:var(--sf-text)] hover:underline"
              />
              {item.children.length > 0 ? (
                <ul className="mt-1 space-y-1 pl-3">
                  {item.children.map((child) => (
                    <li key={child.id}>
                      <NavLink
                        item={child}
                        layoutBlocks={props.layoutBlocks}
                        className="text-sm text-[color:var(--sf-text-muted)] underline-offset-2 hover:text-[color:var(--sf-text)] hover:underline"
                      />
                    </li>
                  ))}
                </ul>
              ) : null}
            </li>
          ))}
        </ul>
      </nav>
    </footer>
  );
}
