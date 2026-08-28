import Link from "next/link";
import type { DashboardStats } from "@/lib/admin-queries";
import type { ContentCreatorDashboardStats } from "@/lib/content-creator-queries";
import type { MerchantType } from "@/lib/merchant-types";
import { merchantTypeLabel, PLAN_INTERVAL_LABELS, type PlanInterval } from "@/lib/merchant-types";
import type { ShopFeatures } from "@/lib/shop-features";
import { card, cardTitle, pageMain, pageSubtitle, pageTitle, tableHead, tableRow, tableWrap, badge } from "@/lib/ui-classes";

function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}

function formatDateTime(iso: string, timeZone: string) {
  return new Date(iso).toLocaleString("en-US", {
    timeZone,
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function StatCard(props: { label: string; value: string | number; sub?: string }) {
  return (
    <div className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
        {props.label}
      </p>
      <p className="mt-1 text-2xl font-semibold tracking-tight text-zinc-900 dark:text-zinc-50">
        {props.value}
      </p>
      {props.sub ? (
        <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">{props.sub}</p>
      ) : null}
    </div>
  );
}

function planIntervalLabel(interval: string) {
  return PLAN_INTERVAL_LABELS[interval as PlanInterval] ?? "per month";
}

function ContentCreatorDashboard(props: {
  stats: ContentCreatorDashboardStats;
  shopName: string;
  merchantType: MerchantType;
  showHeader?: boolean;
}) {
  const { stats, shopName, merchantType, showHeader = true } = props;

  return (
    <>
      {showHeader ? (
        <div>
          <h1 className={pageTitle}>Dashboard</h1>
          <p className={pageSubtitle}>
            Overview for {shopName}{" "}
            <span className={badge}>{merchantTypeLabel(merchantType)}</span>
          </p>
        </div>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Membership
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Active plans" value={stats.activePlanCount} sub={`${stats.planCount} total`} />
          <StatCard label="Content blocks" value={stats.contentBlockCount} />
          <Link
            href="/admin/plans"
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white p-4 text-center transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
          >
            <span className="text-2xl">+</span>
            <span className="mt-1 text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
              Add plan
            </span>
          </Link>
        </div>
      </section>

      {stats.plans.length > 0 ? (
        <section className={`min-w-0 ${card}`}>
          <h2 className={cardTitle}>Your plans</h2>
          <div className={`mt-3 ${tableWrap}`}>
            <table className="w-full min-w-[24rem] text-left text-sm">
              <thead>
                <tr className={tableHead}>
                  <th className="px-3 py-2 font-medium">Plan</th>
                  <th className="px-3 py-2 font-medium">Price</th>
                  <th className="px-3 py-2 font-medium">Gated content</th>
                </tr>
              </thead>
              <tbody>
                {stats.plans.map((plan) => (
                  <tr key={plan.id} className={tableRow}>
                    <td className="px-3 py-2.5 font-medium text-zinc-900 dark:text-zinc-50">{plan.name}</td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-400">
                      {formatPrice(plan.priceCents)} {planIntervalLabel(plan.interval)}
                    </td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-400">
                      {plan._count.contentBlocks} block{plan._count.contentBlocks === 1 ? "" : "s"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : (
        <section className={card}>
          <h2 className={cardTitle}>Get started</h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Create subscription tiers with different prices and content levels. Add the Membership
            section to your storefront from Page layout.
          </p>
          <Link href="/admin/plans" className="mt-4 inline-block text-sm font-medium text-zinc-900 underline dark:text-zinc-100">
            Create your first plan →
          </Link>
        </section>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/admin/plans"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Plans</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Set subscription prices and what each tier includes.
          </p>
        </Link>
        <Link
          href="/admin/events"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Events</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Push live sessions and drops onto member calendars.
          </p>
        </Link>
        <Link
          href="/admin/content"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Content</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Write posts and sections — lock them to specific plans.
          </p>
        </Link>
        <Link
          href="/admin/storefront"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Storefront</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Manage your live theme, custom pages, and publish changes.
          </p>
        </Link>
        <Link
          href="/admin/storefront/blocks"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Blocks editor</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Arrange sections and settings for your live theme.
          </p>
        </Link>
      </div>
    </>
  );
}

function SchedulingDashboard(props: {
  stats: DashboardStats;
  shopName: string;
  merchantType: MerchantType;
  timeZone: string;
  showHeader?: boolean;
}) {
  const { stats, shopName, merchantType, timeZone, showHeader = true } = props;

  return (
    <>
      {showHeader ? (
        <div>
          <h1 className={pageTitle}>Dashboard</h1>
          <p className={pageSubtitle}>
            Overview for {shopName}{" "}
            <span className={badge}>{merchantTypeLabel(merchantType)}</span>
          </p>
        </div>
      ) : null}

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Appointments
        </h2>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard label="Today" value={stats.todayCount} sub={formatPrice(stats.todayRevenueCents)} />
          <StatCard label="This week" value={stats.weekCount} sub={formatPrice(stats.weekRevenueCents)} />
          <StatCard label="This month" value={stats.monthCount} sub={formatPrice(stats.monthRevenueCents)} />
          <StatCard label="All time" value={stats.totalCount} />
        </div>
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          Your shop
        </h2>
        <div className="grid gap-3 sm:grid-cols-3">
          <StatCard label="Active staff" value={stats.activeStaff} />
          <StatCard label="Services" value={stats.serviceCount} />
          <Link
            href="/admin/book"
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-zinc-300 bg-white p-4 text-center transition hover:border-zinc-400 hover:bg-zinc-50 dark:border-zinc-700 dark:bg-zinc-900 dark:hover:border-zinc-600 dark:hover:bg-zinc-800"
          >
            <span className="text-2xl">+</span>
            <span className="mt-1 text-xs font-medium uppercase tracking-wide text-zinc-600 dark:text-zinc-400">
              Book appointment
            </span>
          </Link>
        </div>
      </section>

      <section className={`min-w-0 ${card}`}>
        <h2 className={cardTitle}>Recent bookings</h2>
        {stats.recentAppointments.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">No appointments yet.</p>
        ) : (
          <div className={`mt-3 ${tableWrap}`}>
            <table className="w-full min-w-[32rem] text-left text-sm">
              <thead>
                <tr className={tableHead}>
                  <th className="px-3 py-2 font-medium">Client</th>
                  <th className="px-3 py-2 font-medium">Service</th>
                  <th className="px-3 py-2 font-medium">Stylist</th>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Price</th>
                </tr>
              </thead>
              <tbody>
                {stats.recentAppointments.map((a) => (
                  <tr key={a.id} className={tableRow}>
                    <td className="px-3 py-2.5 font-medium text-zinc-900 dark:text-zinc-50">
                      {a.clientName}
                    </td>
                    <td className="px-3 py-2.5">
                      <span className={badge}>{a.serviceName}</span>
                    </td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-400">{a.stylistName}</td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-400">{formatDateTime(a.startAt, timeZone)}</td>
                    <td className="px-3 py-2.5 text-zinc-600 dark:text-zinc-400">{formatPrice(a.priceCents)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link
          href="/admin/storefront"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Storefront</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Manage your live theme, custom pages, and publish changes.
          </p>
        </Link>
        <Link
          href="/admin/storefront/blocks"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Blocks editor</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Arrange sections and settings for your live theme.
          </p>
        </Link>
        <Link
          href="/admin/content"
          className={`${card} transition hover:border-zinc-300 dark:hover:border-zinc-700`}
        >
          <p className="font-semibold text-zinc-900 dark:text-zinc-50">Content</p>
          <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
            Add sections and information to your booking page.
          </p>
        </Link>
      </div>
    </>
  );
}

export function AdminDashboard(props: {
  stats: DashboardStats | null;
  contentStats?: ContentCreatorDashboardStats;
  shopName: string;
  merchantType: MerchantType;
  timeZone: string;
  features: ShopFeatures;
}) {
  const emptyContent = {
    planCount: 0,
    activePlanCount: 0,
    contentBlockCount: 0,
    plans: [],
  };
  const showScheduling = props.features.scheduling && props.stats;
  const showMemberships = props.features.memberships;

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Dashboard</h1>
        <p className={pageSubtitle}>
          Overview for {props.shopName}{" "}
          <span className={badge}>{merchantTypeLabel(props.merchantType)}</span>
        </p>
      </div>

      {showScheduling ? (
        <SchedulingDashboard
          stats={props.stats!}
          shopName={props.shopName}
          merchantType={props.merchantType}
          timeZone={props.timeZone}
          showHeader={false}
        />
      ) : null}

      {showMemberships ? (
        <ContentCreatorDashboard
          stats={props.contentStats ?? emptyContent}
          shopName={props.shopName}
          merchantType={props.merchantType}
          showHeader={false}
        />
      ) : null}

      {!showScheduling && !showMemberships ? (
        <section className={card}>
          <h2 className={cardTitle}>No features enabled</h2>
          <p className="mt-2 text-sm text-zinc-600 dark:text-zinc-400">
            Ask the platform admin to enable Scheduling, Memberships, Events, or Payments for this
            account.
          </p>
        </section>
      ) : null}
    </main>
  );
}
