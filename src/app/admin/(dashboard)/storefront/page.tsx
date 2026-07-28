import { redirect } from "next/navigation";

/** Storefront editing lives in the page layout editor. */
export default function StorefrontPage() {
  redirect("/admin/storefront/layout");
}
