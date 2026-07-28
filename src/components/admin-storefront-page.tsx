"use client";

import Link from "next/link";
import { useActionState } from "react";
import {
  updateStorefrontSettings,
  type StorefrontFormState,
} from "@/app/actions/storefront";
import {
  btn,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type ShopSettings = {
  tagline: string | null;
  heroHeadline: string | null;
  heroSubtext: string | null;
  accentColor: string | null;
  aboutText: string | null;
  contactEmail: string | null;
  contactPhone: string | null;
  addressLine: string | null;
  calendarBlockHeadline: string | null;
  calendarBlockBody: string | null;
  calendarPageHeadline: string | null;
  calendarPageBody: string | null;
};

const ACCENT_COLORS = [
  { value: "", label: "Default (zinc)" },
  { value: "#18181b", label: "Black" },
  { value: "#3b82f6", label: "Blue" },
  { value: "#10b981", label: "Green" },
  { value: "#f59e0b", label: "Amber" },
  { value: "#ef4444", label: "Red" },
  { value: "#8b5cf6", label: "Purple" },
  { value: "#ec4899", label: "Pink" },
];

export function AdminStorefrontPage(props: { settings: ShopSettings }) {
  const { settings } = props;
  const [state, action, pending] = useActionState(
    updateStorefrontSettings,
    {} as StorefrontFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Storefront</h1>
        <p className={pageSubtitle}>
          Customize the look and feel of your public booking page.
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Page layout</h2>
        <p className={cardText}>
          Choose which sections appear on your storefront and drag to reorder them.
        </p>
        <Link href="/admin/storefront/layout" className={`${btn} mt-3 inline-flex`}>
          Edit page layout
        </Link>
      </section>

      <form action={action} className="space-y-6">
        <section className={card}>
          <h2 className={cardTitle}>Hero section</h2>
          <p className={cardText}>
            The headline and subtext shown at the top of your booking page.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={labelUpper}>Headline</span>
              <input
                name="heroHeadline"
                defaultValue={settings.heroHeadline ?? ""}
                className={input}
                placeholder="Welcome to our shop"
              />
            </label>
            <label className="sm:col-span-2">
              <span className={labelUpper}>Subtext</span>
              <input
                name="heroSubtext"
                defaultValue={settings.heroSubtext ?? ""}
                className={input}
                placeholder="Walk-ins welcome. Book online to skip the wait."
              />
            </label>
            <label className="sm:col-span-2">
              <span className={labelUpper}>Tagline (shown in header)</span>
              <input
                name="tagline"
                defaultValue={settings.tagline ?? ""}
                className={input}
                placeholder="Your neighborhood barber"
              />
            </label>
          </div>
        </section>

        <section className={card}>
          <h2 className={cardTitle}>Appearance</h2>
          <p className={cardText}>
            Choose an accent color for buttons and highlights on your page.
          </p>
          <div className="mt-3">
            <label>
              <span className={labelUpper}>Accent color</span>
              <div className="flex flex-wrap gap-2 mt-1">
                {ACCENT_COLORS.map((c) => (
                  <label key={c.value} className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="radio"
                      name="accentColor"
                      value={c.value}
                      defaultChecked={(settings.accentColor ?? "") === c.value}
                      className="h-4 w-4"
                    />
                    {c.value ? (
                      <span
                        className="inline-block h-4 w-4 rounded-full border border-zinc-300 dark:border-zinc-600"
                        style={{ backgroundColor: c.value }}
                      />
                    ) : null}
                    <span className="text-sm text-zinc-700 dark:text-zinc-300">{c.label}</span>
                  </label>
                ))}
              </div>
            </label>
          </div>
        </section>

        <section className={card}>
          <h2 className={cardTitle}>About</h2>
          <p className={cardText}>
            Tell customers about your business. This shows as a section on your booking page.
          </p>
          <div className="mt-3">
            <label>
              <span className={labelUpper}>About text</span>
              <textarea
                name="aboutText"
                rows={4}
                defaultValue={settings.aboutText ?? ""}
                className={input}
                placeholder="We've been serving the community since..."
              />
            </label>
          </div>
        </section>

        <section className={card}>
          <h2 className={cardTitle}>Calendar subscribe</h2>
          <p className={cardText}>
            Copy for the storefront block and the dedicated follow page at{" "}
            <span className="font-mono text-xs">/calendar</span>. Add the block from Page layout.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="sm:col-span-2">
              <span className={labelUpper}>Block headline</span>
              <input
                name="calendarBlockHeadline"
                defaultValue={settings.calendarBlockHeadline ?? ""}
                className={input}
                placeholder="Add us to your calendar"
              />
            </label>
            <label className="sm:col-span-2">
              <span className={labelUpper}>Block text</span>
              <textarea
                name="calendarBlockBody"
                rows={3}
                defaultValue={settings.calendarBlockBody ?? ""}
                className={input}
                placeholder="Signed-in members can follow our calendar so updates show up automatically."
              />
            </label>
            <label className="sm:col-span-2">
              <span className={labelUpper}>Follow page headline</span>
              <input
                name="calendarPageHeadline"
                defaultValue={settings.calendarPageHeadline ?? ""}
                className={input}
                placeholder="Follow our calendar"
              />
            </label>
            <label className="sm:col-span-2">
              <span className={labelUpper}>Follow page text</span>
              <textarea
                name="calendarPageBody"
                rows={5}
                defaultValue={settings.calendarPageBody ?? ""}
                className={input}
                placeholder="Welcome — here’s how to sync our calendar to your phone or computer…"
              />
            </label>
          </div>
        </section>

        <section className={card}>
          <h2 className={cardTitle}>Contact information</h2>
          <p className={cardText}>
            Displayed on your booking page so customers can reach you.
          </p>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label>
              <span className={labelUpper}>Email</span>
              <input
                name="contactEmail"
                type="email"
                defaultValue={settings.contactEmail ?? ""}
                className={input}
                placeholder="hello@yourshop.com"
              />
            </label>
            <label>
              <span className={labelUpper}>Phone</span>
              <input
                name="contactPhone"
                type="tel"
                defaultValue={settings.contactPhone ?? ""}
                className={input}
                placeholder="(555) 555-5555"
              />
            </label>
            <label className="sm:col-span-2">
              <span className={labelUpper}>Address</span>
              <input
                name="addressLine"
                defaultValue={settings.addressLine ?? ""}
                className={input}
                placeholder="123 Main St, Suite 4, City, ST 00000"
              />
            </label>
          </div>
        </section>

        {state.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        {state.ok ? (
          <p className="text-sm text-green-700 dark:text-green-400">Storefront settings saved.</p>
        ) : null}

        <button type="submit" disabled={pending} className={btn}>
          {pending ? "Saving…" : "Save all changes"}
        </button>
      </form>
    </main>
  );
}
