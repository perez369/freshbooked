import { notFound } from "next/navigation";
import { PlatformAccountEdit } from "@/components/platform-account-edit";
import { requirePlatformAdminPage } from "@/lib/platform-page";
import { getAccountById } from "@/lib/schedule-queries";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function EditAccountPage({ params }: Props) {
  await requirePlatformAdminPage();

  const { id } = await params;
  const account = await getAccountById(id);
  if (!account) notFound();

  return <PlatformAccountEdit account={account} />;
}
