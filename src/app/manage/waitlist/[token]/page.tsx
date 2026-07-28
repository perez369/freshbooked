import { notFound, redirect } from "next/navigation";
import { approveWaitlistRequest, rejectWaitlistRequest } from "@/app/actions/waitlist";
import { prisma } from "@/lib/prisma";
import { resolveRequestContext } from "@/lib/request-context";
import { formatTimeInTimeZone } from "@/lib/timezone";
import { btn, card, cardText, cardTitle } from "@/lib/ui-classes";

type Props = { params: Promise<{ token: string }> };

export default async function WaitlistRequestManagePage({ params }: Props) {
  const ctx = await resolveRequestContext();
  if (ctx.kind !== "tenant") notFound();

  const { token } = await params;
  const req = await prisma.appointmentWaitlistRequest.findUnique({
    where: { requestToken: token },
    include: {
      shop: { select: { id: true, name: true, timezone: true } },
      service: { select: { name: true } },
      stylist: { select: { name: true } },
    },
  });
  if (!req || req.shop.id !== ctx.shop.id) notFound();

  const dateLabel = req.startAt.toLocaleDateString("en-US", { timeZone: req.shop.timezone });
  const timeLabel = formatTimeInTimeZone(req.startAt, req.shop.timezone);

  async function onApprove() {
    "use server";
    const result = await approveWaitlistRequest(token);
    if (!result.ok) redirect(`/manage/waitlist/${token}?error=${encodeURIComponent(result.error)}`);
    redirect(`/manage/waitlist/${token}`);
  }

  async function onReject() {
    "use server";
    const result = await rejectWaitlistRequest(token);
    if (!result.ok) redirect(`/manage/waitlist/${token}?error=${encodeURIComponent(result.error)}`);
    redirect(`/manage/waitlist/${token}`);
  }

  return (
    <main className="mx-auto w-full max-w-xl px-4 py-8 sm:px-6">
      <section className={card}>
        <h1 className={cardTitle}>Waitlist request</h1>
        <p className={cardText}>
          {req.requesterName} requested this slot on {dateLabel} at {timeLabel}.
        </p>
        <div className="mt-4 space-y-2 text-sm text-zinc-700 dark:text-zinc-300">
          <p>
            <strong>Service:</strong> {req.service.name}
          </p>
          <p>
            <strong>Stylist:</strong> {req.stylist.name}
          </p>
          {req.requesterEmail ? (
            <p>
              <strong>Email:</strong> {req.requesterEmail}
            </p>
          ) : null}
          {req.requesterPhone ? (
            <p>
              <strong>Phone:</strong> {req.requesterPhone}
            </p>
          ) : null}
          {req.requesterNotes ? (
            <p>
              <strong>Notes:</strong> {req.requesterNotes}
            </p>
          ) : null}
        </div>

        {req.status === "pending" ? (
          <div className="mt-6 flex flex-wrap gap-3">
            <form action={onApprove}>
              <button type="submit" className={btn}>
                Approve request
              </button>
            </form>
            <form action={onReject}>
              <button
                type="submit"
                className="inline-flex items-center justify-center rounded-lg border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-700 hover:bg-zinc-100 dark:border-zinc-700 dark:text-zinc-200 dark:hover:bg-zinc-800"
              >
                Reject request
              </button>
            </form>
          </div>
        ) : (
          <p className="mt-6 text-sm font-medium text-zinc-700 dark:text-zinc-300">
            This request is {req.status}.
          </p>
        )}
      </section>
    </main>
  );
}
