import { notFound, redirect } from "next/navigation";
import { CustomerLoginForm } from "@/components/customer-login-form";
import { getCustomerSession } from "@/lib/customer-auth";
import { resolveRequestContext } from "@/lib/request-context";

type Props = { searchParams?: Promise<{ next?: string }> };

export default async function CustomerLoginPage({ searchParams }: Props) {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const sp = (await searchParams) ?? {};
  const nextPath =
    typeof sp.next === "string" && sp.next.startsWith("/") && !sp.next.startsWith("//")
      ? sp.next
      : "/account";

  const session = await getCustomerSession();
  if (session?.shopId === ctx.shop.id) {
    redirect(nextPath);
  }

  return (
    <CustomerLoginForm
      shopName={ctx.shop.name}
      merchantType={ctx.shop.merchantType}
      nextPath={nextPath}
    />
  );
}
