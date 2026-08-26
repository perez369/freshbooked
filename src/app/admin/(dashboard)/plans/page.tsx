import { AdminPlansPage } from "@/components/admin-plans-page";
import { requireShopFeaturePage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function PlansPage() {
  const { ctx } = await requireShopFeaturePage("memberships");

  const plans = await prisma.contentPlan.findMany({
    where: { shopId: ctx.shop.id },
    orderBy: { sortOrder: "asc" },
    include: { _count: { select: { contentBlocks: true } } },
  });

  return <AdminPlansPage plans={plans} />;
}
