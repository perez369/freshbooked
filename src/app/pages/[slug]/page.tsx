import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { TenantBookView } from "@/components/tenant-book-view";
import { getVisibleShopPageBySlug } from "@/lib/shop-pages";
import { resolveRequestContext } from "@/lib/request-context";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") return {};
  const { slug } = await params;
  const page = await getVisibleShopPageBySlug(ctx.shop.id, slug);
  if (!page) return {};
  return {
    title: page.metaTitle?.trim() || page.title,
    description: page.metaDescription?.trim() || undefined,
  };
}

export default async function ShopPageRoute({ params }: Props) {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const { slug } = await params;
  const page = await getVisibleShopPageBySlug(ctx.shop.id, slug);
  if (!page) notFound();

  return (
    <TenantBookView
      shopId={ctx.shop.id}
      shopSlug={ctx.shop.slug}
      shopName={ctx.shop.name}
      shopTagline={ctx.shop.tagline}
      shopPageId={page.id}
    />
  );
}
