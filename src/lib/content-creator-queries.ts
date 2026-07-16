import { prisma } from "@/lib/prisma";

export async function getContentCreatorDashboardStats(shopId: string) {
  const [planCount, activePlanCount, contentBlockCount, plans] = await Promise.all([
    prisma.contentPlan.count({ where: { shopId } }),
    prisma.contentPlan.count({ where: { shopId, active: true } }),
    prisma.shopContentBlock.count({ where: { shopId } }),
    prisma.contentPlan.findMany({
      where: { shopId, active: true },
      orderBy: { sortOrder: "asc" },
      select: {
        id: true,
        name: true,
        priceCents: true,
        interval: true,
        _count: { select: { contentBlocks: true } },
      },
    }),
  ]);

  return {
    planCount,
    activePlanCount,
    contentBlockCount,
    plans,
  };
}

export type ContentCreatorDashboardStats = Awaited<
  ReturnType<typeof getContentCreatorDashboardStats>
>;
