"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { navLink } from "@/lib/ui-classes";

type SettingsLink = {
  href: string;
  label: string;
  /**
   * How to detect the active route.
   * - prefix (default): pathname === href or starts with href/
   * - exact: pathname === href only
   * - storefront-blocks / storefront-code: theme-scoped editor routes
   */
  match?: "prefix" | "exact" | "storefront-blocks" | "storefront-code";
};

function linkIsActive(pathname: string, link: SettingsLink) {
  switch (link.match) {
    case "exact":
      return pathname === link.href;
    case "storefront-blocks":
      return (
        pathname === "/admin/storefront/blocks" ||
        /\/admin\/storefront\/[^/]+\/blocks$/.test(pathname)
      );
    case "storefront-code":
      return (
        pathname === "/admin/storefront/code" ||
        /\/admin\/storefront\/[^/]+\/code$/.test(pathname)
      );
    default:
      return pathname === link.href || pathname.startsWith(`${link.href}/`);
  }
}

export function AdminSettingsMenu(props: {
  links: SettingsLink[];
  label?: string;
}) {
  const { links, label = "Settings" } = props;
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  const active = links.some((link) => linkIsActive(pathname, link));

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    }
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        aria-expanded={open}
        aria-haspopup="menu"
        onClick={() => setOpen((v) => !v)}
        className={`${navLink} inline-flex items-center gap-1 ${
          active ? "bg-zinc-100 text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100" : ""
        }`}
      >
        {label}
        <span aria-hidden className="text-[10px] opacity-70">
          {open ? "▴" : "▾"}
        </span>
      </button>
      {open ? (
        <div
          role="menu"
          className="absolute left-0 z-30 mt-1 min-w-[11rem] rounded-xl border border-zinc-200 bg-white p-1 shadow-sm dark:border-zinc-800 dark:bg-zinc-900 sm:left-auto sm:right-0"
        >
          {links.map((link) => {
            const isCurrent = linkIsActive(pathname, link);
            return (
              <Link
                key={link.href}
                href={link.href}
                role="menuitem"
                onClick={() => setOpen(false)}
                className={`block rounded-lg px-3 py-2 text-sm transition ${
                  isCurrent
                    ? "bg-zinc-100 font-medium text-zinc-900 dark:bg-zinc-800 dark:text-zinc-50"
                    : "text-zinc-700 hover:bg-zinc-50 dark:text-zinc-300 dark:hover:bg-zinc-800/80"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
