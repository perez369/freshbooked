import { AdminSchedulePage } from "@/lib/admin-schedule-page";

type Props = { searchParams?: Promise<{ date?: string; view?: string }> };

export default function SchedulePage(props: Props) {
  return <AdminSchedulePage searchParams={props.searchParams} />;
}
