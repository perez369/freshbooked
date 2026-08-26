"use client";

import Link from "next/link";
import { useActionState, useTransition } from "react";
import {
  addDomainToAccount,
  removeDomain,
  updateAccount,
  updateShopOwner,
  type PlatformFormState,
} from "@/app/actions/platform";
import { startOwnerImpersonation } from "@/app/actions/impersonate";
import type { PlatformAccountSummary } from "@/components/platform-accounts";
import { FeatureFlagsFields } from "@/components/feature-flags-fields";
import { MerchantTypeSelect } from "@/components/merchant-type-select";
import { featuresFromShop } from "@/lib/shop-features";
import { formatPlatformFeePercent } from "@/lib/square-billing-utils";
import {
  btn,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  navLink,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

function isManagedStoreHost(hostname: string) {
  return hostname.toLowerCase().endsWith(".store.freshbooked.com");
}

export function PlatformAccountEdit(props: { account: PlatformAccountSummary }) {
  const { account } = props;
  const [impersonatePending, startImpersonate] = useTransition();

  const [accountState, accountAction, accountPending] = useActionState(
    updateAccount,
    {} as PlatformFormState,
  );
  const [ownerState, ownerAction, ownerPending] = useActionState(
    updateShopOwner,
    {} as PlatformFormState,
  );
  const [domainState, domainAction, domainPending] = useActionState(
    addDomainToAccount,
    {} as PlatformFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <Link href="/" className={`${navLink} -ml-2.5 inline-flex`}>
          ← Back to accounts
        </Link>
        <h1 className={`${pageTitle} mt-3`}>Edit account</h1>
        <p className={pageSubtitle}>
          Update configuration for <span className="font-medium">{account.name}</span>.
        </p>
        <div className="mt-3">
          <button
            type="button"
            disabled={impersonatePending}
            className={btn}
            onClick={() => {
              startImpersonate(async () => {
                await startOwnerImpersonation(account.id);
              });
            }}
          >
            {impersonatePending ? "Opening…" : "Access as merchant"}
          </button>
          <p className="mt-1.5 text-xs text-zinc-500 dark:text-zinc-400">
            Opens this shop&apos;s admin as the owner for support. A banner lets you end the
            session.
          </p>
        </div>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Business details</h2>
        <p className={cardText}>
          Name, account id, and tagline. Changing the account id updates{" "}
          <span className="font-mono text-xs">{account.slug}.store.freshbooked.com</span>.
        </p>
        <form action={accountAction} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="shopId" value={account.id} />
          <label className="sm:col-span-2">
            <span className={labelUpper}>Business name</span>
            <input name="name" required defaultValue={account.name} className={input} />
          </label>
          <label>
            <span className={labelUpper}>Account id</span>
            <input name="slug" required defaultValue={account.slug} className={input} />
          </label>
          <label>
            <span className={labelUpper}>Tagline</span>
            <input name="tagline" defaultValue={account.tagline ?? ""} className={input} />
          </label>
          <MerchantTypeSelect defaultValue={account.merchantType} />
          <FeatureFlagsFields defaults={featuresFromShop(account)} />
          <label>
            <span className={labelUpper}>FreshBooked platform fee (%)</span>
            <input
              name="platformFeePercent"
              type="number"
              min={0}
              max={90}
              step="0.01"
              defaultValue={formatPlatformFeePercent(account.platformFeeBps)}
              className={input}
            />
          </label>
          <p className="sm:col-span-2 text-xs text-zinc-500 dark:text-zinc-400">
            Taken as an application fee on each Square membership charge for this merchant (0–90%).
          </p>
          <div className="sm:col-span-2">
            <button type="submit" disabled={accountPending} className={btn}>
              {accountPending ? "Saving…" : "Save details"}
            </button>
          </div>
        </form>
        {accountState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{accountState.error}</p>
        ) : null}
        {accountState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Details saved.</p>
        ) : null}
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Owner</h2>
        <p className={cardText}>
          The owner signs in at <span className="font-mono">/admin/login</span> on the shop domain.
        </p>
        <form action={ownerAction} className="mt-3 grid gap-3 sm:grid-cols-2">
          <input type="hidden" name="shopId" value={account.id} />
          <label>
            <span className={labelUpper}>Owner name</span>
            <input
              name="ownerName"
              required
              defaultValue={account.owner.name}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Owner email</span>
            <input
              name="ownerEmail"
              type="email"
              required
              defaultValue={account.owner.email}
              className={input}
            />
          </label>
          <div className="sm:col-span-2">
            <button type="submit" disabled={ownerPending} className={btn}>
              {ownerPending ? "Saving…" : "Save owner"}
            </button>
          </div>
        </form>
        {ownerState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{ownerState.error}</p>
        ) : null}
        {ownerState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Owner saved.</p>
        ) : null}
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Domains</h2>
        <p className={cardText}>
          The store subdomain is provisioned automatically. Custom domains (for example{" "}
          <span className="font-mono text-xs">luna1tutoring.com</span>) are registered on
          Vercel and need DNS at the merchant&apos;s registrar.
        </p>

        {account.domains.length === 0 ? (
          <p className="mt-3 text-sm text-zinc-500 dark:text-zinc-400">No domains attached.</p>
        ) : (
          <ul className="mt-3 space-y-2">
            {account.domains.map((d) => {
              const managed = isManagedStoreHost(d.hostname);
              return (
                <li
                  key={d.id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-zinc-200 px-3 py-2 dark:border-zinc-800"
                >
                  <div className="min-w-0">
                    <a
                      href={`https://${d.hostname}`}
                      target="_blank"
                      rel="noreferrer"
                      className="font-mono text-sm text-zinc-800 underline-offset-2 hover:underline dark:text-zinc-200"
                    >
                      {d.hostname}
                    </a>
                    {managed ? (
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        Default store subdomain
                      </p>
                    ) : null}
                  </div>
                  {managed ? (
                    <span className="shrink-0 text-xs text-zinc-400">Required</span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => removeDomain(d.id)}
                      className="text-sm text-red-600 hover:underline dark:text-red-400"
                    >
                      Remove
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        )}

        <form action={domainAction} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
          <input type="hidden" name="shopId" value={account.id} />
          <label className="min-w-[12rem] flex-1">
            <span className={labelUpper}>Add custom domain</span>
            <input name="domain" required className={input} placeholder="luna1tutoring.com" />
          </label>
          <button type="submit" disabled={domainPending} className={btn}>
            Add domain
          </button>
        </form>
        {domainState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{domainState.error}</p>
        ) : null}
        {domainState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Domain added.</p>
        ) : null}
      </section>
    </main>
  );
}
