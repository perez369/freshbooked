import { redirect } from "next/navigation";
import { ImpersonateHandoff } from "@/app/admin/impersonate/handoff-client";
import { resolveRequestContext } from "@/lib/request-context";

type Props = {
  searchParams: Promise<{ token?: string }>;
};

export default async function AdminImpersonatePage({ searchParams }: Props) {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") {
    redirect("/");
  }

  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token.trim() : "";
  if (!token) {
    redirect("/admin/login?error=impersonate_missing");
  }

  return <ImpersonateHandoff token={token} />;
}
