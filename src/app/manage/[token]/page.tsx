import { notFound } from "next/navigation";
import { ManageBookingClient } from "@/components/manage-booking-client";
import {
  getAppointmentByManageToken,
  getServicesForShop,
  getStylistsForShop,
} from "@/lib/schedule-queries";
import { resolveRequestContext } from "@/lib/request-context";

type Props = { params: Promise<{ token: string }> };

export default async function ManageBookingPage({ params }: Props) {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const { token } = await params;
  const appointment = await getAppointmentByManageToken(token);
  if (!appointment || appointment.shopId !== ctx.shop.id) notFound();

  const [stylists, services] = await Promise.all([
    getStylistsForShop(ctx.shop.id),
    getServicesForShop(ctx.shop.id),
  ]);

  return (
    <ManageBookingClient
      appointmentId={appointment.id}
      manageToken={token}
      shopSlug={ctx.shop.slug}
      shopName={ctx.shop.name}
      timeZone={ctx.shop.timezone}
      clientName={appointment.clientName}
      email={appointment.email}
      phone={appointment.phone}
      isFlexible={appointment.isFlexible}
      notes={appointment.notes}
      startAtIso={appointment.startAt.toISOString()}
      stylistId={appointment.stylistId}
      serviceId={appointment.serviceId}
      stylists={stylists}
      services={services}
    />
  );
}
