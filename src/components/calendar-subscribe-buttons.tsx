"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useState } from "react";
import { btnSm } from "@/lib/ui-classes";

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

function AppleLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path
        fill="currentColor"
        d="M18.71 19.5c-.83 1.24-1.71 2.45-3.05 2.47-1.34.03-1.77-.79-3.29-.79-1.53 0-2 .77-3.27.82-1.31.05-2.3-1.32-3.14-2.53C4.25 17 2.94 12.45 4.7 9.39c.87-1.52 2.43-2.48 4.12-2.51 1.28-.02 2.5.87 3.29.87.78 0 2.26-1.07 3.81-.91.65.03 2.47.26 3.64 1.98-.09.06-2.17 1.28-2.15 3.81.03 3.02 2.65 4.03 2.68 4.04-.03.07-.42 1.44-1.38 2.83M13 3.5c.73-.83 1.94-1.46 2.94-1.5.13 1.17-.34 2.35-1.04 3.19-.69.85-1.83 1.51-2.95 1.42-.15-1.15.41-2.35 1.05-3.11z"
      />
    </svg>
  );
}

function GoogleCalendarLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path fill="#4285F4" d="M19.5 4.5h-2.2V3h-1.6v1.5H8.3V3H6.7v1.5H4.5A1.5 1.5 0 0 0 3 6v13.5A1.5 1.5 0 0 0 4.5 21h15a1.5 1.5 0 0 0 1.5-1.5V6a1.5 1.5 0 0 0-1.5-1.5z" />
      <path fill="#fff" d="M19.5 9.8H4.5V6c0-.3.2-.5.5-.5h2.2v1.2h1.6V5.5h7.4v1.2h1.6V5.5h2.2c.3 0 .5.2.5.5v3.8z" />
      <path fill="#EA4335" d="M8.2 13.1h1.8v1.8H8.2zm0 3.3h1.8v1.8H8.2z" />
      <path fill="#FBBC04" d="M11.1 13.1h1.8v1.8h-1.8zm0 3.3h1.8v1.8h-1.8z" />
      <path fill="#34A853" d="M14 13.1h1.8v1.8H14zm0 3.3h1.8v1.8H14z" />
      <path fill="#4285F4" d="M16.9 13.1H18.7v1.8h-1.8z" />
    </svg>
  );
}

function OutlookLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path fill="#0078D4" d="M13.2 4.5h7.3c.6 0 1 .4 1 1v13c0 .6-.4 1-1 1h-7.3V4.5z" />
      <path fill="#28A8EA" d="M13.2 8.2h8.3v3.1h-8.3zm0 4.7h8.3v3.1h-8.3z" />
      <path fill="#0364B8" d="M3.5 7.2v10.1l9.7 2.2V4.5L3.5 7.2z" />
      <ellipse cx="8.2" cy="12.2" rx="3.1" ry="3.4" fill="#fff" />
      <ellipse cx="8.2" cy="12.2" rx="1.8" ry="2.1" fill="#28A8EA" />
    </svg>
  );
}

function YahooLogo() {
  return (
    <svg viewBox="0 0 24 24" className="h-6 w-6" aria-hidden="true">
      <path
        fill="#6001D2"
        d="M12.9 14.2 18.4 3h2.6l-7.2 14.4v3.1h-2.5v-3.1L4 3h2.7l4.7 9.6 1.5 1.6zM20.5 17.8c0 1.2-.9 2.1-2.1 2.1s-2.1-.9-2.1-2.1.9-2.1 2.1-2.1 2.1.9 2.1 2.1z"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
      <path
        d="M12 3v12m0 0 4-4m-4 4-4-4M5 21h14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CopyIcon() {
  return (
    <svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none" aria-hidden="true">
      <path
        d="M8 8V6a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2M6 8h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const providerClassName =
  "group flex items-center gap-3 rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-left shadow-sm transition hover:border-zinc-300 hover:bg-zinc-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-zinc-400 dark:border-zinc-800 dark:bg-zinc-950 dark:hover:border-zinc-700 dark:hover:bg-zinc-900";

type Provider = {
  id: string;
  label: string;
  hint: string;
  icon: ReactNode;
  href: (p: CalendarSubscribeButtonsProps) => string;
  external?: boolean;
};

const PROVIDERS: Provider[] = [
  {
    id: "apple",
    label: "Apple Calendar",
    hint: "iPhone, iPad, Mac",
    icon: <AppleLogo />,
    href: (p) => p.webcalUrl,
  },
  {
    id: "google",
    label: "Google Calendar",
    hint: "Web & Android",
    icon: <GoogleCalendarLogo />,
    href: (p) => googleCalendarUrl(p.webcalUrl),
    external: true,
  },
  {
    id: "office",
    label: "Outlook",
    hint: "Microsoft 365",
    icon: <OutlookLogo />,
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
    <div className="space-y-4">
      <div className="grid gap-2.5 sm:grid-cols-2">
        {PROVIDERS.map((provider) => (
          <a
            key={provider.id}
            href={provider.href({ feedUrl, webcalUrl, calendarName })}
            className={providerClassName}
            {...(provider.external ? { target: "_blank", rel: "noreferrer" } : {})}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 text-zinc-900 dark:bg-zinc-900 dark:text-zinc-100">
              {provider.icon}
            </span>
            <span className="min-w-0">
              <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                {provider.label}
              </span>
              <span className="block text-xs text-zinc-500 dark:text-zinc-400">{provider.hint}</span>
            </span>
          </a>
        ))}
        <Link href="/calendar/yahoo" className={providerClassName}>
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-zinc-100 dark:bg-zinc-900">
            <YahooLogo />
          </span>
          <span className="min-w-0">
            <span className="block text-sm font-semibold text-zinc-900 dark:text-zinc-50">
              Yahoo Calendar
            </span>
            <span className="block text-xs text-zinc-500 dark:text-zinc-400">Step-by-step guide</span>
          </span>
        </Link>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-zinc-100 pt-4 dark:border-zinc-800">
        <a href={feedUrl} className={`${btnSm} gap-1.5`} download>
          <DownloadIcon />
          Download .ics
        </a>
        <button type="button" className={`${btnSm} gap-1.5`} onClick={copyFeedUrl}>
          <CopyIcon />
          {copied ? "Copied!" : "Copy feed URL"}
        </button>
      </div>
    </div>
  );
}
