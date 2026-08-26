"use client";

import Link from "next/link";

const PRIVACY_HREF = "https://freshbooked.com/privacy";
const TERMS_HREF = "https://freshbooked.com/terms";

export function SmsConsentField(props: {
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  required?: boolean;
  /** Include a named checkbox input for form posts. */
  name?: string;
}) {
  const { checked, onChange, disabled = false, required = false, name } = props;

  return (
    <div className="rounded-xl border border-zinc-200 bg-zinc-50/80 px-3 py-3 dark:border-zinc-800 dark:bg-zinc-950/40">
      <label className="flex cursor-pointer items-start gap-3">
        <input
          type="checkbox"
          name={name}
          value="on"
          checked={checked}
          required={required}
          disabled={disabled}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-1 h-4 w-4 shrink-0 rounded border-zinc-300 text-zinc-900 focus:ring-zinc-400 dark:border-zinc-600 dark:bg-zinc-900"
        />
        <span className="text-xs leading-relaxed text-zinc-600 dark:text-zinc-400">
          I agree to receive transactional text messages from FreshBooked and this shop about my
          bookings, including confirmations, reminders, schedule updates, and related customer care
          messages. Message frequency varies. Msg &amp; data rates may apply. Reply HELP for help
          or STOP to opt out. Consent is not a condition of booking. Mobile information will not be
          sold or shared with third parties for promotional or marketing purposes.{" "}
          <Link
            href={PRIVACY_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Privacy Policy
          </Link>{" "}
          and{" "}
          <Link
            href={TERMS_HREF}
            target="_blank"
            rel="noopener noreferrer"
            className="underline hover:text-zinc-900 dark:hover:text-zinc-100"
          >
            Terms of Service
          </Link>
          .
        </span>
      </label>
    </div>
  );
}
