import { AdminContentPage } from "@/components/admin-content-page";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function ContentPage() {
  const { ctx } = await requireTenantAdminPage();
  const isContentCreator = isContentCreatorMerchant(ctx.shop.merchantType);

  const [blocks, plans] = await Promise.all([
    prisma.shopContentBlock.findMany({
      where: { shopId: ctx.shop.id },
      orderBy: { sortOrder: "asc" },
      include: { requiredPlan: { select: { name: true } } },
    }),
    isContentCreator
      ? prisma.contentPlan.findMany({
          where: { shopId: ctx.shop.id },
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true },
        })
      : Promise.resolve([]),
  ]);

  return (
    <AdminContentPage blocks={blocks} plans={plans} isContentCreator={isContentCreator} />
  );
}
