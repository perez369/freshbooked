import { AdminContentPage } from "@/components/admin-content-page";
import { requireTenantAdminPage } from "@/lib/owner-page";
import { prisma } from "@/lib/prisma";

export default async function ContentPage() {
  const { ctx } = await requireTenantAdminPage();

  const blocks = await prisma.shopContentBlock.findMany({
    where: { shopId: ctx.shop.id },
    orderBy: { sortOrder: "asc" },
  });

  return <AdminContentPage blocks={blocks} />;
}
