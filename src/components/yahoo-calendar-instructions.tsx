"use client";

import Link from "next/link";
import { useState } from "react";
import {
  btnSm,
  card,
  cardText,
  cardTitle,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type Step = {
  title: string;
  body: string;
  /** Image under public/, e.g. /calendar/yahoo-step-1.png */
  imageSrc: string;
  imageAlt: string;
};

const STEPS: Step[] = [
  {
    title: "Open Yahoo Calendar",
    body: "Go to calendar.yahoo.com and sign in if asked.",
    imageSrc: "/calendar/yahoo-step-1.png",
    imageAlt: "Yahoo Calendar home screen",
  },
  {
    title: "Open the Others menu",
    body: 'On the left-hand panel, click the gear next to "Others".',
    imageSrc: "/calendar/yahoo-step-2.png",
    imageAlt: "Gear icon next to Others in the left panel",
  },
  {
    title: "Follow other calendars",
    body: 'Click "Follow other calendars".',
    imageSrc: "/calendar/yahoo-step-3.png",
    imageAlt: "Follow other calendars option in the menu",
  },
  {
    title: "Add the calendar",
    body: 'Fill out the "Add calendar" form using the values below, then click Save.',
    imageSrc: "/calendar/yahoo-step-4.png",
    imageAlt: "Add calendar form in Yahoo Calendar",
  },
];

function ScreenshotSlot(props: { src: string; alt: string }) {
  const { src, alt } = props;
  return (
    <figure className="mt-4 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950">
      {/* eslint-disable-next-line @next/next/no-img-element -- screenshots dropped into public/calendar */}
      <img
        src={src}
        alt={alt}
        className="mx-auto block h-auto w-full max-w-lg object-contain"
        onError={(e) => {
          e.currentTarget.style.display = "none";
          const fallback = e.currentTarget.nextElementSibling;
          if (fallback instanceof HTMLElement) fallback.hidden = false;
        }}
      />
      <div
        hidden
        className="flex min-h-40 items-center justify-center border border-dashed border-transparent px-4 py-8 text-center text-sm text-zinc-500 dark:text-zinc-400"
      >
        Screenshot placeholder — add {src}
      </div>
    </figure>
  );
}

export function YahooCalendarInstructions(props: {
  shopName: string;
  feedUrl: string;
  calendarTitle: string;
}) {
  const { shopName, feedUrl, calendarTitle } = props;
  const [copied, setCopied] = useState(false);

  async function copyFeedUrl() {
    try {
      await navigator.clipboard.writeText(feedUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  }

  return (
    <main className={pageMain}>
      <div className="mx-auto max-w-2xl">
        <p className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {shopName}
        </p>
        <h1 className={`${pageTitle} mt-1`}>Add to Yahoo Calendar</h1>
        <p className={pageSubtitle}>
          Yahoo doesn&apos;t support one-click subscribe. Follow these steps to add your{" "}
          {shopName} calendar feed.
        </p>

        <ol className="mt-8 space-y-6">
          {STEPS.map((step, index) => (
            <li key={step.title} className={card}>
              <div className="flex gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-zinc-900 text-xs font-semibold text-white dark:bg-zinc-100 dark:text-zinc-900">
                  {index + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <h2 className={cardTitle}>{step.title}</h2>
                  <p className={cardText}>{step.body}</p>
                  {index === 0 ? (
                    <a
                      href="https://calendar.yahoo.com/"
                      target="_blank"
                      rel="noreferrer"
                      className={`${btnSm} mt-3`}
                    >
                      Open calendar.yahoo.com
                    </a>
                  ) : null}
                  {index === 3 ? (
                    <dl className="mt-4 space-y-4 rounded-xl border border-zinc-200 bg-zinc-50 p-4 text-sm dark:border-zinc-800 dark:bg-zinc-950">
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Calendar title
                        </dt>
                        <dd className="mt-1.5 font-medium text-zinc-900 dark:text-zinc-100">
                          {calendarTitle}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Calendar URL
                        </dt>
                        <dd className="mt-1.5 break-all font-mono text-xs text-zinc-800 dark:text-zinc-200">
                          {feedUrl}
                        </dd>
                        <button type="button" className={`${btnSm} mt-3`} onClick={copyFeedUrl}>
                          {copied ? "Copied!" : "Copy Calendar URL"}
                        </button>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Color
                        </dt>
                        <dd className="mt-1.5 text-zinc-700 dark:text-zinc-300">Any color you like</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Refresh
                        </dt>
                        <dd className="mt-1.5 text-zinc-700 dark:text-zinc-300">Automatically</dd>
                      </div>
                      <div>
                        <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                          Remind
                        </dt>
                        <dd className="mt-1.5 text-zinc-700 dark:text-zinc-300">30 minutes before</dd>
                      </div>
                    </dl>
                  ) : null}
                  <ScreenshotSlot src={step.imageSrc} alt={step.imageAlt} />
                </div>
              </div>
            </li>
          ))}
        </ol>

        <p className="mt-6 text-center text-sm text-zinc-500 dark:text-zinc-400">
          <Link href="/calendar" className="underline underline-offset-2">
            Back to calendar options
          </Link>
          {" · "}
          <Link href="/" className="underline underline-offset-2">
            Back to {shopName}
          </Link>
        </p>
      </div>
    </main>
  );
}
