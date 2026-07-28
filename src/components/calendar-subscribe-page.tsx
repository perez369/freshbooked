"use client";

import Link from "next/link";
import { CalendarSubscribeButtons } from "@/components/calendar-subscribe-buttons";
import {
  btn,
  card,
  cardText,
  cardTitle,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

export function CalendarSubscribePage(props: {
  shopName: string;
  headline: string;
  body: string;
  signedIn: boolean;
  feedUrl: string | null;
  webcalUrl: string | null;
  calendarName: string;
}) {
  const { shopName, headline, body, signedIn, feedUrl, webcalUrl, calendarName } = props;

  return (
    <main className={pageMain}>
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {shopName}
        </p>
        <h1 className={`${pageTitle} mt-1`}>{headline}</h1>
        <p className={`${pageSubtitle} whitespace-pre-wrap`}>{body}</p>

        <section className={`${card} mt-8`}>
          {!signedIn ? (
            <>
              <h2 className={cardTitle}>Sign in to follow</h2>
              <p className={cardText}>
                Members get a personal calendar feed. Sign in (or create your account with a
                one-time code), then return here to add it to Apple, Google, Outlook, and more.
              </p>
              <Link href="/account/login?next=/calendar" className={`${btn} mt-4 inline-flex`}>
                Member sign in
              </Link>
            </>
          ) : feedUrl && webcalUrl ? (
            <>
              <h2 className={cardTitle}>Follow the calendar</h2>
              <p className={cardText}>
                Choose your calendar app. New appointments and events appear automatically when
                they&apos;re added.
              </p>
              <div className="mt-4">
                <CalendarSubscribeButtons
                  feedUrl={feedUrl}
                  webcalUrl={webcalUrl}
                  calendarName={calendarName}
                />
              </div>
              <details className="mt-6 text-sm text-zinc-600 dark:text-zinc-400">
                <summary className="cursor-pointer font-medium text-zinc-800 dark:text-zinc-200">
                  About following a calendar
                </summary>
                <p className="mt-2">
                  When you subscribe, items from this feed show up on your own calendar. When new
                  ones are added, they sync automatically — usually within about an hour.
                </p>
              </details>
            </>
          ) : (
            <>
              <h2 className={cardTitle}>Calendar unavailable</h2>
              <p className={cardText}>We couldn&apos;t load your feed. Try again from your account.</p>
              <Link href="/account" className={`${btn} mt-4 inline-flex`}>
                Your account
              </Link>
            </>
          )}
        </section>

        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/" className="underline underline-offset-2">
            Back to {shopName}
          </Link>
        </p>
      </div>
    </main>
  );
}
