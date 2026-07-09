import { AdminStaffPage } from "@/components/admin-staff-page";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function StaffAdminPage() {
  const { ctx } = await requireTenantAdminPage();

  const staff = await prisma.stylist.findMany({
    where: { shopId: ctx.shop.id },
    orderBy: [{ active: "desc" }, { name: "asc" }],
    include: { _count: { select: { appointments: true } } },
  });

  return <AdminStaffPage staff={staff} />;
}
