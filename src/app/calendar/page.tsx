import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { CalendarSubscribePage } from "@/components/calendar-subscribe-page";
import {
  ensureShopCustomerMembership,
  getCustomerSession,
} from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";

const DEFAULT_HEADLINE = "Follow our calendar";
const DEFAULT_BODY =
  "Add this calendar to your phone or computer so new events and appointments show up automatically.";

export default async function CalendarPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const shop = await prisma.shop.findUniqueOrThrow({
    where: { id: ctx.shop.id },
    select: {
      name: true,
      calendarPageHeadline: true,
      calendarPageBody: true,
    },
  });

  const session = await getCustomerSession();
  const signedIn = Boolean(session && session.shopId === ctx.shop.id);

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";

  let feedUrl: string | null = null;
  let webcalUrl: string | null = null;

  if (signedIn && session) {
    const membership = await ensureShopCustomerMembership(ctx.shop.id, session.userId);
    feedUrl = `${proto}://${host}/api/calendar/${membership.calendarFeedToken}`;
    webcalUrl = feedUrl.replace(/^https:/, "webcal:").replace(/^http:/, "webcal:");
  }

  return (
    <CalendarSubscribePage
      shopName={shop.name}
      headline={shop.calendarPageHeadline?.trim() || DEFAULT_HEADLINE}
      body={shop.calendarPageBody?.trim() || DEFAULT_BODY}
      signedIn={signedIn}
      feedUrl={feedUrl}
      webcalUrl={webcalUrl}
      calendarName={shop.name}
    />
  );
}
