"use client";

import Link from "next/link";
import { btn, card, cardText, cardTitle } from "@/lib/ui-classes";

const DEFAULT_HEADLINE = "Add us to your calendar";
const DEFAULT_BODY =
  "Signed-in members can follow our calendar so updates show up in Apple, Google, Outlook, and more.";

export function StorefrontCalendarSubscribeBlock(props: {
  headline: string | null;
  body: string | null;
  signedIn: boolean;
  loginHref: string;
  preview?: boolean;
}) {
  const headline = props.headline?.trim() || DEFAULT_HEADLINE;
  const body = props.body?.trim() || DEFAULT_BODY;

  return (
    <section className={card}>
      <h2 className={cardTitle}>{headline}</h2>
      <p className={`${cardText} whitespace-pre-wrap`}>{body}</p>
      {props.preview ? (
        <span className={`${btn} mt-4 inline-flex opacity-60`}>Follow calendar</span>
      ) : props.signedIn ? (
        <Link href="/calendar" className={`${btn} mt-4 inline-flex`}>
          Follow calendar
        </Link>
      ) : (
        <Link
          href={`${props.loginHref}?next=/calendar`}
          className={`${btn} mt-4 inline-flex`}
        >
          Sign in to follow
        </Link>
      )}
    </section>
  );
}
