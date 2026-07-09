import { headers } from "next/headers";

export async function getRequestPathname(): Promise<string> {
  const h = await headers();
  return h.get("x-pathname") ?? "";
}

export function isAdminPath(pathname: string): boolean {
  return pathname === "/admin" || pathname.startsWith("/admin/");
}
