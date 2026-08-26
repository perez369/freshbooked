"use client";

import { useActionState } from "react";
import { createAccount, type PlatformFormState } from "@/app/actions/platform";
import { AccountRowMenu } from "@/components/account-row-menu";
import { FeatureFlagsFields } from "@/components/feature-flags-fields";
import { MerchantTypeSelect } from "@/components/merchant-type-select";
import type { MerchantType } from "@/lib/merchant-types";
import { merchantTypeLabel } from "@/lib/merchant-types";
import { enabledFeatureLabels, featuresFromShop } from "@/lib/shop-features";
import {
  badge,
  btn,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
  panelMuted,
  tableHead,
  tableRow,
  tableWrap,
} from "@/lib/ui-classes";

export type PlatformAccountSummary = {
  id: string;
  name: string;
  slug: string;
  merchantType: MerchantType;
  tagline: string | null;
  platformFeeBps: number;
  featureScheduling: boolean;
  featureMemberships: boolean;
  featureEvents: boolean;
  featurePayments: boolean;
  owner: { id: string; email: string; name: string };
  domains: { id: string; hostname: string }[];
  _count: { appointments: number; stylists: number; services: number };
};

export function PlatformAccounts(props: { accounts: PlatformAccountSummary[] }) {
  const { accounts } = props;
  const [createState, createAction, createPending] = useActionState(
    createAccount,
    {} as PlatformFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Accounts</h1>
        <p className={pageSubtitle}>
          Manage businesses on FreshBooked. Create an account, then use the menu on each row to
          configure it.
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>New account</h2>
        <p className={cardText}>
          Each account gets <span className="font-mono text-xs">{`{account-id}.store.freshbooked.com`}</span>{" "}
          automatically. Optionally add a custom domain too.
        </p>
        <form
          action={createAction}
          className="mt-3 grid gap-3 sm:grid-cols-2"
          key={createState.ok ? "created" : "new"}
        >
          <label className="sm:col-span-2">
            <span className={labelUpper}>Business name</span>
            <input name="name" required className={input} placeholder="Northside Barbers" />
          </label>
          <label>
            <span className={labelUpper}>Account id (optional)</span>
            <input name="slug" className={input} placeholder="northside-barbers" />
          </label>
          <label>
            <span className={labelUpper}>Tagline (optional)</span>
            <input name="tagline" className={input} />
          </label>
          <MerchantTypeSelect />
          <FeatureFlagsFields />
          <label>
            <span className={labelUpper}>Owner name</span>
            <input name="ownerName" required className={input} placeholder="Morgan Ellis" />
          </label>
          <label>
            <span className={labelUpper}>Owner email</span>
            <input
              name="ownerEmail"
              type="email"
              required
              className={input}
              placeholder="owner@yourshop.com"
            />
          </label>
          <label className="sm:col-span-2">
            <span className={labelUpper}>Extra custom domain (optional)</span>
            <input name="domain" className={input} placeholder="luna1tutoring.com" />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" disabled={createPending} className={btn}>
              {createPending ? "Creating…" : "Create account"}
            </button>
          </div>
        </form>
        {createState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{createState.error}</p>
        ) : null}
        {createState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Account created.</p>
        ) : null}
      </section>

      <section className={`min-w-0 ${card}`}>
        <h2 className={cardTitle}>All accounts</h2>
        <p className={cardText}>
          {accounts.length === 0
            ? "No accounts yet."
            : `${accounts.length} account${accounts.length === 1 ? "" : "s"} connected.`}
        </p>

        {accounts.length > 0 ? (
          <div className={`mt-4 ${tableWrap}`}>
            <table className="w-full min-w-[36rem] text-left text-sm">
              <thead>
                <tr className={tableHead}>
                  <th className="px-3 py-2 font-medium">Business</th>
                  <th className="px-3 py-2 font-medium">Type</th>
                  <th className="px-3 py-2 font-medium">Owner</th>
                  <th className="px-3 py-2 font-medium">Domains</th>
                  <th className="px-3 py-2 font-medium">Activity</th>
                  <th className="w-10 px-3 py-2" aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {accounts.map((a) => (
                  <tr key={a.id} className={tableRow}>
                    <td className="px-3 py-3 align-top">
                      <p className="font-medium text-zinc-900 dark:text-zinc-50">{a.name}</p>
                      <p className="mt-0.5 font-mono text-xs text-zinc-500 dark:text-zinc-400">
                        {a.slug}
                      </p>
                      {a.tagline ? (
                        <p className="mt-1 text-xs text-zinc-600 dark:text-zinc-400">{a.tagline}</p>
                      ) : null}
                    </td>
                    <td className="px-3 py-3 align-top">
                      <span className={badge}>{merchantTypeLabel(a.merchantType)}</span>
                      <div className="mt-2 flex flex-wrap gap-1">
                        {enabledFeatureLabels(featuresFromShop(a)).map((label) => (
                          <span key={label} className={badge}>
                            {label}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-3 py-3 align-top">
                      <p className="text-zinc-800 dark:text-zinc-200">{a.owner.name}</p>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        {a.owner.email}
                      </p>
                    </td>
                    <td className="px-3 py-3 align-top">
                      {a.domains.length === 0 ? (
                        <span className="text-zinc-500 dark:text-zinc-400">None</span>
                      ) : (
                        <ul className="space-y-1">
                          {a.domains.map((d) => (
                            <li
                              key={d.id}
                              className="font-mono text-xs text-zinc-700 dark:text-zinc-300"
                            >
                              {d.hostname}
                            </li>
                          ))}
                        </ul>
                      )}
                    </td>
                    <td className="px-3 py-3 align-top text-xs text-zinc-500 dark:text-zinc-400">
                      {a._count.stylists} stylists
                      <br />
                      {a._count.services} services
                      <br />
                      {a._count.appointments} appointments
                    </td>
                    <td className="px-3 py-3 align-top">
                      <AccountRowMenu accountId={a.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>

      <div className={panelMuted}>
        <p className="text-xs text-zinc-600 dark:text-zinc-400">
          Merchant sites use{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-[0.7rem] dark:bg-zinc-800">
            {"{account-id}.store.freshbooked.com"}
          </code>
          . Extra custom domains still need DNS pointed at Vercel. Platform admin is served from{" "}
          <code className="rounded bg-zinc-100 px-1 py-0.5 text-[0.7rem] dark:bg-zinc-800">
            PLATFORM_HOSTS
          </code>
          .
        </p>
      </div>
    </main>
  );
}
