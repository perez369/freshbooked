"use client";

import { usePathname } from "next/navigation";

/** Applies fill-viewport chrome only on the storefront layout editor (client pathname is reliable on soft nav). */
export function AdminShellFrame(props: {
  header: React.ReactNode;
  footer: React.ReactNode;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const fillViewport = /\/admin\/storefront\/[^/]+\/blocks$/.test(pathname);

  return (
    <div
      className={
        fillViewport
          ? "flex h-dvh flex-col overflow-hidden font-sans"
          : "flex min-h-screen flex-col font-sans"
      }
    >
      {props.header}
      <div
        className={
          fillViewport
            ? "flex min-h-0 flex-1 flex-col overflow-hidden"
            : "flex flex-1 flex-col"
        }
      >
        {props.children}
      </div>
      {props.footer}
    </div>
  );
}
