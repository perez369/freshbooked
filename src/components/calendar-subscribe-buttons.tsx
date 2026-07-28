"use client";

import Link from "next/link";
import { useState } from "react";
import { btn, btnSm } from "@/lib/ui-classes";

export type CalendarSubscribeButtonsProps = {
  feedUrl: string;
  webcalUrl: string;
  calendarName: string;
};

function googleCalendarUrl(webcalUrl: string) {
  return `https://calendar.google.com/calendar/r?cid=${encodeURIComponent(webcalUrl)}`;
}

function outlookOfficeUrl(feedUrl: string, calendarName: string) {
  const params = new URLSearchParams({
    url: feedUrl,
    name: calendarName,
  });
  return `https://outlook.office.com/calendar/0/addfromweb?${params.toString()}`;
}

const PROVIDERS: {
  id: string;
  label: string;
  href: (p: CalendarSubscribeButtonsProps) => string;
  external?: boolean;
}[] = [
  {
    id: "apple",
    label: "Apple Calendar",
    href: (p) => p.webcalUrl,
  },
  {
    id: "google",
    label: "Google Calendar",
    href: (p) => googleCalendarUrl(p.webcalUrl),
    external: true,
  },
  {
    id: "office",
    label: "Outlook / Microsoft 365",
    href: (p) => outlookOfficeUrl(p.feedUrl, p.calendarName),
    external: true,
  },
];

export function CalendarSubscribeButtons(props: CalendarSubscribeButtonsProps) {
  const { feedUrl, webcalUrl, calendarName } = props;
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
    <div className="space-y-3">
      <div className="grid gap-2 sm:grid-cols-2">
        {PROVIDERS.map((provider) => (
          <a
            key={provider.id}
            href={provider.href({ feedUrl, webcalUrl, calendarName })}
            className={`${btn} text-center`}
            {...(provider.external ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            {provider.label}
          </a>
        ))}
        <Link href="/calendar/yahoo" className={`${btn} text-center`}>
          Yahoo Calendar
        </Link>
      </div>
      <div className="flex flex-wrap gap-2">
        <a href={feedUrl} className={btnSm} download>
          Download .ics
        </a>
        <button type="button" className={btnSm} onClick={copyFeedUrl}>
          {copied ? "Copied!" : "Copy feed URL"}
        </button>
      </div>
    </div>
  );
}
