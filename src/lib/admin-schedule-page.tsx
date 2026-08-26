import { ScheduleApp, type AppointmentRow } from "@/components/schedule-app";
import type { ScheduleViewMode } from "@/components/schedule-calendar";
import { getShopAvailability } from "@/lib/availability-db";
import { addDaysYmd, startOfWeekYmd, todayYmd } from "@/lib/date-bounds";
import { requireSchedulingMerchantPage } from "@/lib/owner-page";
import {
  getAppointmentsForShopDay,
  getAppointmentsForShopRange,
  getServicesForShop,
  getStylistsForShop,
} from "@/lib/schedule-queries";

type Props = { searchParams?: Promise<{ date?: string; view?: string }> };

function parseView(raw: string | undefined): ScheduleViewMode {
  if (raw === "list" || raw === "day" || raw === "week") return raw;
  return "week";
}

function toRows(
  appointments: Awaited<ReturnType<typeof getAppointmentsForShopDay>>,
): AppointmentRow[] {
  return appointments.map((a) => ({
    id: a.id,
    clientName: a.clientName,
    email: a.email,
    phone: a.phone,
    isFlexible: a.isFlexible,
    notes: a.notes,
    startAt: a.startAt.toISOString(),
    seriesId: a.seriesId,
    seriesIndex: a.seriesIndex,
    cancelRequestedAt: a.cancelRequestedAt?.toISOString() ?? null,
    stylist: { id: a.stylist.id, name: a.stylist.name },
    service: {
      id: a.service.id,
      name: a.service.name,
      durationMinutes: a.service.durationMinutes,
      priceCents: a.service.priceCents,
    },
  }));
}

export async function AdminSchedulePage({ searchParams }: Props) {
  const { ctx } = await requireSchedulingMerchantPage();
  const timeZone = ctx.shop.timezone;

  const sp = (await searchParams) ?? {};
  const dateYmd =
    typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date)
      ? sp.date
      : todayYmd(timeZone);
  const view = parseView(typeof sp.view === "string" ? sp.view : undefined);

  const [stylists, services, shopHours, appointments] = await Promise.all([
    getStylistsForShop(ctx.shop.id),
    getServicesForShop(ctx.shop.id),
    getShopAvailability(ctx.shop.id),
    view === "week"
      ? getAppointmentsForShopRange(
          ctx.shop.id,
          startOfWeekYmd(dateYmd, timeZone),
          addDaysYmd(startOfWeekYmd(dateYmd, timeZone), 6),
          timeZone,
        )
      : getAppointmentsForShopDay(ctx.shop.id, dateYmd, timeZone),
  ]);

  return (
    <ScheduleApp
      shopSlug={ctx.shop.slug}
      shopName={ctx.shop.name}
      shopTagline={ctx.shop.tagline}
      timeZone={timeZone}
      dateBasePath="/admin/schedule"
      dateYmd={dateYmd}
      view={view}
      shopHours={shopHours}
      stylists={stylists}
      services={services}
      appointments={toRows(appointments)}
    />
  );
}
