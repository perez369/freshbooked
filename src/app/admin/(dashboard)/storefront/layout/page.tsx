import { redirect } from "next/navigation";

/** Legacy path — blocks editor moved to /admin/storefront/blocks. */
export default function StorefrontLayoutRedirectPage() {
  redirect("/admin/storefront/blocks");
}
