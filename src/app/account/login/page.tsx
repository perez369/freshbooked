import { notFound, redirect } from "next/navigation";
import { CustomerLoginForm } from "@/components/customer-login-form";
import { getCustomerSession } from "@/lib/customer-auth";
import { isContentCreatorMerchant } from "@/lib/merchant-types";
import { resolveRequestContext } from "@/lib/request-context";

export default async function CustomerLoginPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();
  if (!isContentCreatorMerchant(ctx.shop.merchantType)) notFound();

  const session = await getCustomerSession();
  if (session?.shopId === ctx.shop.id) {
    redirect("/account");
  }

  return <CustomerLoginForm shopName={ctx.shop.name} />;
}
