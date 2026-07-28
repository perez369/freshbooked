"use client";

import Link from "next/link";
import { ConsumerBookPanel } from "@/components/consumer-book-panel";
import { ConsumerBookWizard } from "@/components/consumer-book-wizard";
import { StorefrontCalendarSubscribeBlock } from "@/components/storefront-calendar-subscribe-block";
import { StorefrontPlansBlock } from "@/components/storefront-plans-block";
import { StorefrontServicesBlock } from "@/components/storefront-services-block";
import { StorefrontTeamBlock } from "@/components/storefront-team-block";
import type { StorefrontLayoutItem } from "@/lib/storefront-blocks";
import type { StorefrontPreviewData } from "@/lib/storefront-preview-data";
import { card, cardText, cardTitle, navLink, pageMain, pageSubtitle, pageTitle } from "@/lib/ui-classes";

type StorefrontBlocksViewProps = {
  blocks: StorefrontLayoutItem[];
  data: StorefrontPreviewData;
  highlightedBlockId?: string | null;
  preview?: boolean;
  className?: string;
};

function blockShell(
  blockId: string,
  highlightedBlockId: string | null | undefined,
  children: React.ReactNode,
) {
  const highlighted = highlightedBlockId === blockId;
  return (
    <div
      className={`rounded-xl transition-shadow ${
        highlighted ? "ring-2 ring-zinc-900 ring-offset-2 dark:ring-zinc-100" : ""
      }`}
    >
      {children}
    </div>
  );
}

export function StorefrontBlocksView(props: StorefrontBlocksViewProps) {
  const {
    blocks,
    data,
    highlightedBlockId,
    preview = false,
    className = pageMain,
  } = props;

  const headline = data.heroHeadline || data.shopName;
  const subtext =
    data.heroSubtext ||
    data.shopTagline ||
    (data.plans.length > 0
      ? "Choose a membership tier to support this creator."
      : "Schedule your visit online. You will receive a link to change or cancel.");
  const accentStyle = data.accentColor
    ? ({ "--accent": data.accentColor, "--accent-fg": "#fff" } as React.CSSProperties)
    : undefined;
  const canBook = data.stylists.length > 0 && data.services.length > 0;
  const visibleBlocks = blocks.filter((block) => block.visible);

  return (
    <main className={className} style={accentStyle}>
      {!preview ? (
        <div className="flex justify-end">
          {data.member.signedIn ? (
            <Link href={data.member.accountHref} className={navLink}>
              {data.member.subscribedPlanName
                ? `Member · ${data.member.subscribedPlanName}`
                : "Your account"}
            </Link>
          ) : (
            <Link href={data.member.loginHref} className={navLink}>
              Member sign in
            </Link>
          )}
        </div>
      ) : null}
      {visibleBlocks.map((block) => {
        switch (block.blockType) {
          case "hero":
            return blockShell(
              block.id,
              highlightedBlockId,
              <div key={block.id}>
                <h1 className={pageTitle}>{headline}</h1>
                <p className={pageSubtitle}>{subtext}</p>
              </div>,
            );
          case "about":
            if (!data.aboutText) return null;
            return blockShell(
              block.id,
              highlightedBlockId,
              <section key={block.id} className={card}>
                <h2 className={cardTitle}>About</h2>
                <p className="mt-2 whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300">
                  {data.aboutText}
                </p>
              </section>,
            );
          case "services":
            return blockShell(
              block.id,
              highlightedBlockId,
              <StorefrontServicesBlock
                key={block.id}
                services={data.services}
                layout={data.servicesLayout}
              />,
            );
          case "staff":
            if (data.stylists.length === 0) return null;
            return blockShell(
              block.id,
              highlightedBlockId,
              <StorefrontTeamBlock key={block.id} members={data.stylists} />,
            );
          case "booking":
            if (!canBook) {
              return blockShell(
                block.id,
                highlightedBlockId,
                <p
                  key={block.id}
                  className={`${cardText} rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900`}
                >
                  Online booking is not available yet. Please contact the shop.
                </p>,
              );
            }
            return blockShell(
              block.id,
              highlightedBlockId,
              <ConsumerBookPanel
                key={block.id}
                shopSlug={data.shopSlug}
                stylists={data.stylists}
                services={data.services}
                defaultDateYmd={data.defaultDateYmd}
                defaultClientName={data.member.customerName ?? undefined}
                preview={preview}
              />,
            );
          case "booking_wizard":
            if (!canBook) {
              return blockShell(
                block.id,
                highlightedBlockId,
                <p
                  key={block.id}
                  className={`${cardText} rounded-2xl border border-zinc-200 bg-white p-4 shadow-sm dark:border-zinc-800 dark:bg-zinc-900`}
                >
                  Online booking is not available yet. Please contact the shop.
                </p>,
              );
            }
            return blockShell(
              block.id,
              highlightedBlockId,
              <ConsumerBookWizard
                key={block.id}
                shopSlug={data.shopSlug}
                stylists={data.stylists}
                services={data.services}
                defaultDateYmd={data.defaultDateYmd}
                defaultClientName={data.member.customerName ?? undefined}
                preview={preview}
              />,
            );
          case "contact": {
            if (!data.contactEmail && !data.contactPhone && !data.addressLine) {
              return null;
            }
            return blockShell(
              block.id,
              highlightedBlockId,
              <section key={block.id} className={card}>
                <h2 className={cardTitle}>Contact</h2>
                <div className="mt-2 space-y-1 text-sm text-zinc-700 dark:text-zinc-300">
                  {data.contactEmail ? (
                    <p>
                      Email:{" "}
                      <span className="underline">{data.contactEmail}</span>
                    </p>
                  ) : null}
                  {data.contactPhone ? (
                    <p>
                      Phone:{" "}
                      <span className="underline">{data.contactPhone}</span>
                    </p>
                  ) : null}
                  {data.addressLine ? <p>Address: {data.addressLine}</p> : null}
                </div>
              </section>,
            );
          }
          case "content": {
            if (!block.contentBlockId) return null;
            const content = data.contentById[block.contentBlockId];
            if (!content) return null;
            return blockShell(
              block.id,
              highlightedBlockId,
              <section key={block.id} className={card}>
                {content.title ? <h2 className={cardTitle}>{content.title}</h2> : null}
                {content.requiredPlanName ? (
                  <p
                    className={`${content.title ? "mt-2" : ""} text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400`}
                  >
                    {content.requiredPlanName} members only
                  </p>
                ) : null}
                {content.locked ? (
                  <div className={`${content.title || content.requiredPlanName ? "mt-2" : ""}`}>
                    <p className="text-sm text-zinc-600 dark:text-zinc-400">
                      This content is for {content.requiredPlanName} members.
                    </p>
                    <Link
                      href={
                        data.member.signedIn
                          ? data.member.accountHref
                          : data.member.loginHref
                      }
                      className="mt-3 inline-block text-sm font-medium text-zinc-900 underline dark:text-zinc-100"
                    >
                      {data.member.signedIn ? "Upgrade your plan" : "Sign in to unlock"}
                    </Link>
                  </div>
                ) : (
                  <p
                    className={`${content.title || content.requiredPlanName ? "mt-2" : ""} whitespace-pre-wrap text-sm text-zinc-700 dark:text-zinc-300`}
                  >
                    {content.body}
                  </p>
                )}
              </section>,
            );
          }
          case "plans":
            return blockShell(
              block.id,
              highlightedBlockId,
              <StorefrontPlansBlock
                key={block.id}
                plans={data.plans}
                member={data.member}
                preview={preview}
              />,
            );
          case "calendar_subscribe":
            return blockShell(
              block.id,
              highlightedBlockId,
              <StorefrontCalendarSubscribeBlock
                key={block.id}
                headline={data.calendarBlockHeadline}
                body={data.calendarBlockBody}
                signedIn={data.member.signedIn}
                loginHref={data.member.loginHref}
                preview={preview}
              />,
            );
          default:
            return null;
        }
      })}
    </main>
  );
}
