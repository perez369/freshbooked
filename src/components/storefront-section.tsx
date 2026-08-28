"use client";

import type { CSSProperties, ReactNode } from "react";
import {
  sectionDesignFromBlockSettings,
  sectionDesignStyles,
} from "@/lib/storefront-section-settings";

export function StorefrontSection(props: {
  blockId?: string;
  settings: Record<string, unknown> | null | undefined;
  isHero?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const design = sectionDesignFromBlockSettings(props.settings);
  const shell = sectionDesignStyles(design, { isHero: props.isHero });
  return (
    <section
      id={props.blockId ? `sf-block-${props.blockId}` : undefined}
      className={`${shell.className} ${props.className ?? ""}`.trim()}
      style={shell.style}
    >
      <div className={shell.innerClassName}>{props.children}</div>
    </section>
  );
}

export function sfCardClass(extra = "") {
  return `sf-card rounded-[var(--sf-radius)] border border-[color:var(--sf-border)] bg-[color:var(--sf-surface)] p-4 shadow-sm ${extra}`.trim();
}

export function sfHeadingClass(extra = "") {
  return `sf-heading text-xl font-[weight:var(--sf-heading-weight)] text-[color:var(--sf-text)] [font-family:var(--sf-heading-font)] ${extra}`.trim();
}

export function sfMutedClass(extra = "") {
  return `text-sm text-[color:var(--sf-text-muted)] ${extra}`.trim();
}

export function sfButtonClass(variant: "solid" | "outline" | "soft" = "solid") {
  const base =
    "sf-btn inline-flex items-center justify-center rounded-[var(--sf-radius-sm)] px-4 py-2 text-sm font-medium transition";
  if (variant === "outline") {
    return `${base} border border-[color:var(--sf-primary)] text-[color:var(--sf-primary)] bg-transparent`;
  }
  if (variant === "soft") {
    return `${base} bg-[color:var(--sf-primary)]/10 text-[color:var(--sf-primary)]`;
  }
  return `${base} bg-[color:var(--sf-primary)] text-[color:var(--sf-primary-text)]`;
}

export function heroOverlayStyle(opacity: number): CSSProperties {
  return {
    backgroundColor: `color-mix(in srgb, var(--sf-text) ${opacity}%, transparent)`,
  };
}
