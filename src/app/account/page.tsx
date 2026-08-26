import { headers } from "next/headers";
import { notFound, redirect } from "next/navigation";
import { CustomerAccountPage } from "@/components/customer-account-page";
import {
  ensureShopCustomerMembership,
  getActiveSubscription,
  getCustomerSession,
} from "@/lib/customer-auth";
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

  const { features } = ctx.shop;
  const membership = await ensureShopCustomerMembership(ctx.shop.id, session.userId);

  const hdrs = await headers();
  const host = hdrs.get("x-forwarded-host") ?? hdrs.get("host") ?? "localhost:3000";
  const proto = hdrs.get("x-forwarded-proto") ?? "http";
  const feedUrl = `${proto}://${host}/api/calendar/${membership.calendarFeedToken}`;
  const webcalUrl = feedUrl.replace(/^https:/, "webcal:").replace(/^http:/, "webcal:");

  const [subscription, plans, shopPayments, appointments] = await Promise.all([
    features.memberships
      ? getActiveSubscription(ctx.shop.id, session.userId)
      : Promise.resolve(null),
    features.memberships
      ? prisma.contentPlan.findMany({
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
        })
      : Promise.resolve([]),
    features.memberships && features.payments
      ? prisma.shop.findUnique({
          where: { id: ctx.shop.id },
          select: {
            squareAccessTokenEnc: true,
            squareLocationId: true,
          },
        })
      : Promise.resolve(null),
    features.scheduling
      ? prisma.appointment.findMany({
          where: { shopId: ctx.shop.id, customerUserId: session.userId },
          orderBy: { startAt: "asc" },
          include: {
            service: { select: { name: true, durationMinutes: true, priceCents: true } },
            stylist: { select: { name: true } },
          },
        })
      : Promise.resolve([]),
  ]);

  const applicationId =
    process.env.NEXT_PUBLIC_SQUARE_APPLICATION_ID?.trim() ||
    process.env.SQUARE_APPLICATION_ID?.trim() ||
    null;
  const paymentsConnected = shopPayments ? isShopSquareConnected(shopPayments) : false;

  return (
    <CustomerAccountPage
      showScheduling={features.scheduling}
      showMemberships={features.memberships}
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
      feedKind={features.memberships ? "events" : "appointments"}
      payments={
        features.memberships && features.payments
          ? {
              connected: paymentsConnected,
              applicationId,
              locationId: shopPayments?.squareLocationId ?? null,
              scriptSrc: squareWebPaymentsScriptSrc(),
            }
          : null
      }
    />
  );
}
