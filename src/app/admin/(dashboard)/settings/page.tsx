import { AdminGeneralSettingsPage } from "@/components/admin-general-settings-page";
import {
  isCancellationPolicy,
  type CancellationPolicy,
} from "@/lib/cancellation-policy";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function GeneralSettingsPage() {
  const { ctx } = await requireTenantAdminPage();
  const shop = await prisma.shop.findUniqueOrThrow({
    where: { id: ctx.shop.id },
    select: {
      timezone: true,
      cancellationPolicy: true,
      cancellationMinHoursBefore: true,
    },
  });

  const cancellationPolicy: CancellationPolicy = isCancellationPolicy(shop.cancellationPolicy)
    ? shop.cancellationPolicy
    : "allow";

  return (
    <AdminGeneralSettingsPage
      timezone={shop.timezone}
      cancellationPolicy={cancellationPolicy}
      cancellationMinHoursBefore={shop.cancellationMinHoursBefore}
    />
  );
}
