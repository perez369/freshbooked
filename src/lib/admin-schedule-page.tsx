import { ScheduleApp, type AppointmentRow } from "@/components/schedule-app";
import {
  getAppointmentsForShopDay,
  getServicesForShop,
  getStylistsForShop,
} from "@/lib/schedule-queries";
import { todayYmd } from "@/lib/date-bounds";
import { requireSchedulingMerchantPage } from "@/lib/owner-page";

type Props = { searchParams?: Promise<{ date?: string }> };

export async function AdminSchedulePage({ searchParams }: Props) {
  const { ctx } = await requireSchedulingMerchantPage();

  const sp = (await searchParams) ?? {};
  const dateYmd =
    typeof sp.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(sp.date)
      ? sp.date
      : todayYmd();

  const [stylists, services, appointments] = await Promise.all([
    getStylistsForShop(ctx.shop.id),
    getServicesForShop(ctx.shop.id),
    getAppointmentsForShopDay(ctx.shop.id, dateYmd),
  ]);

  const rows: AppointmentRow[] = appointments.map((a) => ({
    id: a.id,
    clientName: a.clientName,
    phone: a.phone,
    notes: a.notes,
    startAt: a.startAt.toISOString(),
    stylist: { id: a.stylist.id, name: a.stylist.name },
    service: {
      id: a.service.id,
      name: a.service.name,
      durationMinutes: a.service.durationMinutes,
      priceCents: a.service.priceCents,
    },
  }));

  return (
    <ScheduleApp
      shopSlug={ctx.shop.slug}
      shopName={ctx.shop.name}
      shopTagline={ctx.shop.tagline}
      dateBasePath="/admin/schedule"
      dateYmd={dateYmd}
      stylists={stylists}
      services={services}
      appointments={rows}
    />
  );
}
