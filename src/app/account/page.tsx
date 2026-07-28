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

    return (
      <CustomerAccountPage
        mode="creator"
        shopName={ctx.shop.name}
        timeZone={ctx.shop.timezone}
        customerName={session.name}
        customerEmail={session.email}
        subscription={subscription}
        plans={plans}
        appointments={[]}
        feedUrl={feedUrl}
        webcalUrl={webcalUrl}
        feedKind="events"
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
    />
  );
}
