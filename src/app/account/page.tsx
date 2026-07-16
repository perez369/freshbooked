import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { CustomerAccountPage } from "@/components/customer-account-page";
import { getActiveSubscription, getCustomerSession } from "@/lib/customer-auth";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";

export default async function AccountPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();
  if (!isContentCreatorMerchant(ctx.shop.merchantType)) notFound();

  const session = await getCustomerSession();
  if (!session || session.shopId !== ctx.shop.id) {
    redirect("/account/login");
  }

  const [subscription, plans] = await Promise.all([
    getActiveSubscription(ctx.shop.id, session.userId),
    prisma.contentPlan.findMany({
      where: { shopId: ctx.shop.id, active: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        description: true,
        features: true,
        priceCents: true,
        interval: true,
      },
    }),
  ]);

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const feedUrl = subscription
    ? `${proto}://${host}/api/calendar/${subscription.calendarFeedToken}`
    : null;
  const webcalUrl = feedUrl
    ? feedUrl.replace(/^https:/, "webcal:").replace(/^http:/, "webcal:")
    : null;

  return (
    <CustomerAccountPage
      shopName={ctx.shop.name}
      customerName={session.name}
      customerEmail={session.email}
      subscription={subscription}
      plans={plans}
      feedUrl={feedUrl}
      webcalUrl={webcalUrl}
    />
  );
}
