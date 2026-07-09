import { redirect } from "next/navigation";
import { PlatformLoginForm } from "@/components/platform-login-form";
import { getPlatformSession } from "@/lib/platform-auth";
import { resolveRequestContext } from "@/lib/request-context";

export default async function LoginPage() {
  const ctx = await resolveRequestContext();

  if (ctx.kind === "unknown-domain") {
    redirect("/");
  }

  if (ctx.kind === "platform") {
    const session = await getPlatformSession();
    if (session) redirect("/");
    return <PlatformLoginForm />;
  }

  redirect("/admin/login");
}
