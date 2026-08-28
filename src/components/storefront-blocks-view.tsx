"use client";

import { useEffect } from "react";
import Link from "next/link";
import { ConsumerBookPanel } from "@/components/consumer-book-panel";
import { ConsumerBookWizard } from "@/components/consumer-book-wizard";
import { StorefrontCalendarSubscribeBlock } from "@/components/storefront-calendar-subscribe-block";
import { StorefrontPlansBlock } from "@/components/storefront-plans-block";
import { StorefrontServicesBlock } from "@/components/storefront-services-block";
import {
  sfButtonClass,
  sfCardClass,
  sfHeadingClass,
  sfMutedClass,
  StorefrontSection,
} from "@/components/storefront-section";
import { StorefrontTeamBlock } from "@/components/storefront-team-block";
import type { StorefrontLayoutItem } from "@/lib/storefront-blocks";
import { parseBookingBlockStyle } from "@/lib/storefront-block-settings";
import type { StorefrontPageSegment } from "@/lib/storefront-block-liquid-render";
import type { StorefrontPreviewData } from "@/lib/storefront-preview-data";
import {
  DEFAULT_THEME_SETTINGS,
  sanitizeCustomCss,
  themeCssVariables,
  themeFontStylesheets,
} from "@/lib/storefront-theme";

type StorefrontBlocksViewProps = {
  blocks: StorefrontLayoutItem[];
  data: StorefrontPreviewData;
  pageSegments?: StorefrontPageSegment[];
  highlightedBlockId?: string | null;
  preview?: boolean;
  className?: string;
  onSelectBlock?: (blockId: string) => void;
};

function useThemeFontStylesheets(sheets: ReturnType<typeof themeFontStylesheets>) {
  useEffect(() => {
    const hrefs = [
      ...(sheets.googleHref ? [sheets.googleHref] : []),
      ...sheets.customUrls,
    ];
    if (hrefs.length === 0) return;

    const added: HTMLLinkElement[] = [];
    for (const href of hrefs) {
      if (document.querySelector(`link[data-sf-theme-fonts="${href}"]`)) continue;
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = href;
      link.dataset.sfThemeFonts = href;
      document.head.appendChild(link);
      added.push(link);
    }

    return () => {
      for (const link of added) link.remove();
    };
  }, [sheets.googleHref, sheets.customUrls.join("|")]);
}

function IslandBlock(props: {
  block: StorefrontLayoutItem;
  data: StorefrontPreviewData;
  preview: boolean;
}) {
  const { block, data, preview } = props;
  const canBook = data.stylists.length > 0 && data.services.length > 0;

  switch (block.blockType) {
    case "booking": {
      const bookingStyle = parseBookingBlockStyle(block.settings);
      if (!canBook) {
        return (
          <StorefrontSection blockId={block.id} settings={block.settings}>
            <p className={sfCardClass(sfMutedClass())}>
              Online booking is not available yet. Please contact the shop.
            </p>
          </StorefrontSection>
        );
      }
      const bookingProps = {
        shopSlug: data.shopSlug,
        stylists: data.stylists,
        services: data.services,
        defaultDateYmd: data.defaultDateYmd,
        defaultClientName: data.member.customerName ?? undefined,
        defaultEmail: data.member.customerEmail ?? undefined,
        defaultPhone: data.member.customerPhone ?? undefined,
        preview,
      };
      return (
        <StorefrontSection blockId={block.id} settings={block.settings}>
          {bookingStyle === "wizard" ? (
            <ConsumerBookWizard {...bookingProps} />
          ) : (
            <ConsumerBookPanel {...bookingProps} />
          )}
        </StorefrontSection>
      );
    }
    case "calendar_subscribe":
      return (
        <StorefrontSection blockId={block.id} settings={block.settings}>
          <StorefrontCalendarSubscribeBlock
            headline={
              typeof block.settings?.headline === "string"
                ? block.settings.headline
                : data.calendarBlockHeadline
            }
            body={
              typeof block.settings?.body === "string"
                ? block.settings.body
                : data.calendarBlockBody
            }
            signedIn={data.member.signedIn}
            loginHref={data.member.loginHref}
            preview={preview}
          />
        </StorefrontSection>
      );
    case "content": {
      if (!block.contentBlockId) return null;
      const content = data.contentById[block.contentBlockId];
      if (!content) return null;
      return (
        <StorefrontSection blockId={block.id} settings={block.settings}>
          <section className={sfCardClass()}>
            {content.title ? <h2 className={sfHeadingClass()}>{content.title}</h2> : null}
            {content.requiredPlanName ? (
              <p className={`${sfMutedClass()} mt-2 text-xs uppercase tracking-wide`}>
                {content.requiredPlanName} members only
              </p>
            ) : null}
            {content.locked ? (
              <div className="mt-2">
                <p className={sfMutedClass()}>
                  This content is for {content.requiredPlanName} members.
                </p>
                <Link
                  href={data.member.signedIn ? data.member.accountHref : data.member.loginHref}
                  className={`${sfButtonClass("soft")} mt-3`}
                >
                  {data.member.signedIn ? "Upgrade your plan" : "Sign in to unlock"}
                </Link>
              </div>
            ) : (
              <p className={`${sfMutedClass()} mt-2 whitespace-pre-wrap`}>{content.body}</p>
            )}
          </section>
        </StorefrontSection>
      );
    }
    case "services":
      return (
        <StorefrontSection blockId={block.id} settings={block.settings}>
          <StorefrontServicesBlock services={data.services} layout={data.servicesLayout} />
        </StorefrontSection>
      );
    case "staff":
      if (data.stylists.length === 0) return null;
      return (
        <StorefrontSection blockId={block.id} settings={block.settings}>
          <StorefrontTeamBlock members={data.stylists} />
        </StorefrontSection>
      );
    case "plans":
      return (
        <StorefrontSection blockId={block.id} settings={block.settings}>
          <StorefrontPlansBlock plans={data.plans} member={data.member} preview={preview} />
        </StorefrontSection>
      );
    default:
      return (
        <p className={sfCardClass(sfMutedClass())}>
          Block <code>{block.blockType}</code> needs Liquid output. Edit {block.blockType}.liquid
          in the Code editor.
        </p>
      );
  }
}

export function StorefrontBlocksView(props: StorefrontBlocksViewProps) {
  const {
    blocks,
    data,
    pageSegments = [],
    highlightedBlockId,
    preview = false,
    className = "",
    onSelectBlock,
  } = props;

  const theme = data.theme ?? DEFAULT_THEME_SETTINGS;
  const fontSheets = themeFontStylesheets(theme);
  useThemeFontStylesheets(fontSheets);

  const themeStyle = themeCssVariables(theme);
  const customCss = sanitizeCustomCss(theme.customCss);
  const blockById = new Map(blocks.map((b) => [b.id, b]));

  useEffect(() => {
    if (!preview || !onSelectBlock) return;
    function onClick(e: MouseEvent) {
      const target = e.target as HTMLElement | null;
      const el = target?.closest?.("[data-sf-block]") as HTMLElement | null;
      if (!el?.dataset.sfBlock) return;
      e.preventDefault();
      onSelectBlock?.(el.dataset.sfBlock);
    }
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [preview, onSelectBlock]);

  useEffect(() => {
    if (!highlightedBlockId) return;
    const el = document.querySelector(`[data-sf-block="${highlightedBlockId}"]`);
    if (el instanceof HTMLElement) {
      el.style.outline = "2px solid var(--sf-primary)";
      el.style.outlineOffset = "4px";
      return () => {
        el.style.outline = "";
        el.style.outlineOffset = "";
      };
    }
  }, [highlightedBlockId]);

  return (
    <div
      className={`sf-theme-root w-full min-h-full ${className}`}
      style={{
        ...themeStyle,
        background: "var(--sf-bg)",
        color: "var(--sf-text)",
      }}
    >
      {customCss ? <style>{`.sf-theme-root{${customCss}}`}</style> : null}

      {pageSegments.length > 0
        ? pageSegments.map((segment, index) => {
            if (segment.type === "html") {
              return (
                <div
                  key={`html-${index}`}
                  dangerouslySetInnerHTML={{ __html: segment.html }}
                />
              );
            }
            const block = blockById.get(segment.blockId);
            if (!block) return null;
            return (
              <div key={segment.blockId} data-sf-block={block.id} id={`sf-block-${block.id}`}>
                <IslandBlock block={block} data={data} preview={preview} />
              </div>
            );
          })
        : blocks
            .filter((b) => b.visible)
            .map((block) => (
              <div key={block.id} data-sf-block={block.id} id={`sf-block-${block.id}`}>
                <IslandBlock block={block} data={data} preview={preview} />
              </div>
            ))}
    </div>
  );
}
