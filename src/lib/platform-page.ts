import { notFound, redirect } from "next/navigation";
import { getPlatformSession } from "@/lib/platform-auth";
import { resolveRequestContext } from "@/lib/request-context";

export async function requirePlatformAdminPage() {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "platform") notFound();

  const session = await getPlatformSession();
  if (!session) redirect("/login");

  return session;
}
