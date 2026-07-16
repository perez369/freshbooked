import { notFound } from "next/navigation";
import { AdminPlansPage } from "@/components/admin-plans-page";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function PlansPage() {
  const { ctx } = await requireTenantAdminPage();
  if (!isContentCreatorMerchant(ctx.shop.merchantType)) notFound();

  const plans = await prisma.contentPlan.findMany({
    where: { shopId: ctx.shop.id },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { contentBlocks: true } } },
  });

  return <AdminPlansPage plans={plans} />;
}
