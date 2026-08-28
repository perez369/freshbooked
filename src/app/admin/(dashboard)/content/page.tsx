import { redirect } from "next/navigation";

/** Content blocks are created and edited in the page layout editor. */
export default function ContentPage() {
  redirect("/admin/storefront/blocks");
}
