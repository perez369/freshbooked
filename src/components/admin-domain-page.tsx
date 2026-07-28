"use client";

import { useActionState, useTransition } from "react";
import {
  addShopCustomDomain,
  refreshShopDomainStatus,
  removeShopCustomDomain,
  type DomainFormState,
  type DomainStatus,
} from "@/app/actions/domains";
import {
  badge,
  btn,
  btnSm,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
  tableHead,
  tableRow,
  tableWrap,
} from "@/lib/ui-classes";

function statusLabel(domain: DomainStatus) {
  if (domain.managed) return "Default";
  if (domain.verified === true && domain.misconfigured === false) return "Connected";
  if (domain.verified === true) return "Verified — check DNS";
  if (domain.verified === false) return "Awaiting DNS";
  return "Pending";
}

export function AdminDomainPage(props: {
  defaultHostname: string;
  domains: DomainStatus[];
  vercelConfigured: boolean;
}) {
  const { defaultHostname, domains, vercelConfigured } = props;
  const [state, action, pending] = useActionState(
    addShopCustomDomain,
    {} as DomainFormState,
  );
  const [busy, startTransition] = useTransition();

  const customDomains = domains.filter((d) => !d.managed);

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Domain</h1>
        <p className={pageSubtitle}>
          Your store is always available on the FreshBooked subdomain. Optionally connect your
          own domain (for example <span className="font-mono">luna1tutoring.com</span>).
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Default store URL</h2>
        <p className={cardText}>
          This is provisioned automatically and cannot be removed.
        </p>
        <a
          href={`https://${defaultHostname}`}
          target="_blank"
          rel="noreferrer"
          className="mt-3 inline-block font-mono text-sm text-zinc-800 underline-offset-2 hover:underline dark:text-zinc-200"
        >
          {defaultHostname}
        </a>
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Custom domain</h2>
        <p className={cardText}>
          Point your domain at FreshBooked, then add it here. After DNS propagates, your store
          loads on that domain.
        </p>

        {!vercelConfigured ? (
          <p className="mt-3 text-sm text-amber-700 dark:text-amber-400">
            Custom domain setup is not available yet (Vercel is not configured on this
            environment).
          </p>
        ) : (
          <form action={action} className="mt-4 flex flex-col gap-2 sm:flex-row sm:items-end">
            <label className="min-w-[12rem] flex-1">
              <span className={labelUpper}>Your domain</span>
              <input
                name="domain"
                required
                className={input}
                placeholder="luna1tutoring.com"
                autoComplete="off"
              />
            </label>
            <button type="submit" disabled={pending} className={btn}>
              {pending ? "Adding…" : "Add domain"}
            </button>
          </form>
        )}

        {state.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{state.error}</p>
        ) : null}
        {state.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">
            Domain added. Update DNS using the records below, then check status.
          </p>
        ) : null}
      </section>

      {customDomains.map((domain) => (
        <section key={domain.id} className={card}>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className={cardTitle}>{domain.hostname}</h2>
                <span className={badge}>{statusLabel(domain)}</span>
              </div>
              <p className={cardText}>
                Add these records at your domain registrar (GoDaddy, Namecheap, Cloudflare,
                Google Domains, etc.). DNS can take a few minutes to a few hours.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                className={btnSm}
                disabled={busy}
                onClick={() =>
                  startTransition(async () => {
                    await refreshShopDomainStatus(domain.id);
                  })
                }
              >
                Check status
              </button>
              <button
                type="button"
                className={`${btnSm} text-red-600 dark:text-red-400`}
                disabled={busy}
                onClick={() =>
                  startTransition(async () => {
                    await removeShopCustomDomain(domain.id);
                  })
                }
              >
                Remove
              </button>
            </div>
          </div>

          {domain.dnsRecords.length > 0 ? (
            <div className={`${tableWrap} mt-4`}>
              <table className="min-w-full text-left text-sm">
                <thead className={tableHead}>
                  <tr>
                    <th className="px-3 py-2 font-medium">Type</th>
                    <th className="px-3 py-2 font-medium">Name</th>
                    <th className="px-3 py-2 font-medium">Value</th>
                    <th className="px-3 py-2 font-medium">Why</th>
                  </tr>
                </thead>
                <tbody>
                  {domain.dnsRecords.map((record) => (
                    <tr key={`${record.type}-${record.name}-${record.value}`} className={tableRow}>
                      <td className="px-3 py-2 font-mono text-xs">{record.type}</td>
                      <td className="px-3 py-2 font-mono text-xs">{record.name}</td>
                      <td className="break-all px-3 py-2 font-mono text-xs">{record.value}</td>
                      <td className="px-3 py-2 text-zinc-600 dark:text-zinc-400">
                        {record.purpose}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : null}
        </section>
      ))}
    </main>
  );
}
