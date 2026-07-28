import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { YahooCalendarInstructions } from "@/components/yahoo-calendar-instructions";
import {
  ensureShopCustomerMembership,
  getCustomerSession,
} from "@/lib/customer-auth";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";

export default async function YahooCalendarPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const shop = await prisma.shop.findUniqueOrThrow({
    where: { id: ctx.shop.id },
    select: { name: true },
  });

  const session = await getCustomerSession();
  if (!session || session.shopId !== ctx.shop.id) {
    redirect("/account/login?next=/calendar/yahoo");
  }

  const membership = await ensureShopCustomerMembership(ctx.shop.id, session.userId);
  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const feedUrl = `${proto}://${host}/api/calendar/${membership.calendarFeedToken}`;

  return (
    <YahooCalendarInstructions
      shopName={shop.name}
      feedUrl={feedUrl}
      calendarTitle={shop.name}
    />
  );
}
