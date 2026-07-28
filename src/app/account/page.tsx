import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { CustomerAccountPage } from "@/components/customer-account-page";
import {
  ensureShopCustomerMembership,
  getActiveSubscription,
  getCustomerSession,
} from "@/lib/customer-auth";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";
import { isShopSquareConnected, squareWebPaymentsScriptSrc } from "@/lib/square";

export default async function AccountPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const session = await getCustomerSession();
  if (!session || session.shopId !== ctx.shop.id) {
    redirect("/account/login");
  }

  const isCreator = isContentCreatorMerchant(ctx.shop.merchantType);
  const membership = await ensureShopCustomerMembership(ctx.shop.id, session.userId);

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const feedUrl = `${proto}://${host}/api/calendar/${membership.calendarFeedToken}`;
  const webcalUrl = feedUrl.replace(/^https:/, "webcal:").replace(/^http:/, "webcal:");

  if (isCreator) {
    const [subscription, plans, shopPayments] = await Promise.all([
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
      prisma.shop.findUnique({
        where: { id: ctx.shop.id },
        select: {
          squareAccessTokenEnc: true,
          squareLocationId: true,
        },
      }),
    ]);

    const applicationId =
      process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID?.trim() ||
      process.env.SQUARE_APPLICATION_ID?.trim() ||
      null;
    const paymentsConnected = shopPayments ? isShopSquareConnected(shopPayments) : false;

    return (
      <CustomerAccountPage
        mode="creator"
        shopName={ctx.shop.name}
        timeZone={ctx.shop.timezone}
        customerName={session.name}
        customerEmail={session.email}
        customerPhone={membership.customerPhone}
        subscription={
          subscription
            ? {
                id: subscription.id,
                calendarFeedToken: subscription.calendarFeedToken,
                status: subscription.status,
                cancelAtPeriodEnd: subscription.cancelAtPeriodEnd,
                currentPeriodEnd: subscription.currentPeriodEnd?.toISOString() ?? null,
                plan: subscription.plan,
              }
            : null
        }
        plans={plans}
        appointments={[]}
        feedUrl={feedUrl}
        webcalUrl={webcalUrl}
        feedKind="events"
        payments={{
          connected: paymentsConnected,
          applicationId,
          locationId: shopPayments?.squareLocationId ?? null,
          scriptSrc: squareWebPaymentsScriptSrc(),
        }}
      />
    );
  }

  const appointments = await prisma.appointment.findMany({
    where: { shopId: ctx.shop.id, customerUserId: session.userId },
    orderBy: { startAt: "asc" },
    include: {
      service: { select: { name: true, durationMinutes: true, priceCents: true } },
      stylist: { select: { name: true } },
    },
  });

  return (
    <CustomerAccountPage
      mode="scheduling"
      shopName={ctx.shop.name}
      timeZone={ctx.shop.timezone}
      customerName={session.name}
      customerEmail={session.email}
      customerPhone={membership.customerPhone}
      subscription={null}
      plans={[]}
      appointments={appointments.map((a) => ({
        id: a.id,
        startAt: a.startAt.toISOString(),
        serviceName: a.service.name,
        stylistName: a.stylist.name,
        durationMinutes: a.service.durationMinutes,
        priceCents: a.service.priceCents,
        manageToken: a.manageToken,
      }))}
      feedUrl={feedUrl}
      webcalUrl={webcalUrl}
      feedKind="appointments"
      payments={null}
    />
  );
}
