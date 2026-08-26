"use client";

import { useActionState, useEffect, useState } from "react";
import {
  disconnectSquare,
  refundPayment,
  startSquareOAuth,
  type RefundPaymentFormState,
  type ShopPaymentRow,
  type SquareConnectFormState,
} from "@/app/actions/square";
import { formatPlatformFeePercent } from "@/lib/square-billing-utils";
import {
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

function formatPrice(cents: number, currency = "USD") {
  return (cents / 100).toLocaleString(undefined, { style: "currency", currency });
}

function statusLabel(status: string) {
  return status.replaceAll("_", " ");
}

function PaymentRefundRow(props: { payment: ShopPaymentRow }) {
  const remaining = props.payment.amountCents - props.payment.refundedCents;
  const canRefund =
    (props.payment.status === "completed" || props.payment.status === "partially_refunded") &&
    remaining > 0;

  const [state, action, pending] = useActionState(
    refundPayment,
    {} as RefundPaymentFormState,
  );
  const [amount, setAmount] = useState((remaining / 100).toFixed(2));

  useEffect(() => {
    if (state.ok) setAmount((remaining / 100).toFixed(2));
  }, [state.ok, remaining]);

  return (
    <tr className={tableRow}>
      <td className="px-3 py-3 align-top text-sm text-zinc-800 dark:text-zinc-200">
        <div className="font-medium">{props.payment.memberName}</div>
        <div className="text-xs text-zinc-500 dark:text-zinc-400">{props.payment.memberEmail}</div>
        {props.payment.planName ? (
          <div className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{props.payment.planName}</div>
        ) : null}
      </td>
      <td className="px-3 py-3 align-top text-sm text-zinc-800 dark:text-zinc-200">
        {new Date(props.payment.createdAt).toLocaleString()}
      </td>
      <td className="px-3 py-3 align-top text-sm text-zinc-800 dark:text-zinc-200">
        <div>{formatPrice(props.payment.amountCents, props.payment.currency)}</div>
        {props.payment.refundedCents > 0 ? (
          <div className="text-xs text-zinc-500 dark:text-zinc-400">
            Refunded {formatPrice(props.payment.refundedCents, props.payment.currency)}
          </div>
        ) : null}
      </td>
      <td className="px-3 py-3 align-top text-sm capitalize text-zinc-800 dark:text-zinc-200">
        {statusLabel(props.payment.status)}
      </td>
      <td className="px-3 py-3 align-top text-sm">
        {canRefund ? (
          <form action={action} className="flex min-w-[12rem] flex-col gap-2">
            <input type="hidden" name="paymentId" value={props.payment.id} />
            <div>
              <label className={labelUpper} htmlFor={`refund-${props.payment.id}`}>
                Amount (USD)
              </label>
              <input
                id={`refund-${props.payment.id}`}
                name="amountDollars"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder={(remaining / 100).toFixed(2)}
                className={input}
                inputMode="decimal"
              />
              <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                Up to {formatPrice(remaining, props.payment.currency)}. Leave blank for full remaining.
              </p>
            </div>
            <button type="submit" disabled={pending} className={btnSm}>
              {pending ? "Refunding…" : "Refund"}
            </button>
            {state.error ? (
              <p className="text-xs text-red-600 dark:text-red-400">{state.error}</p>
            ) : null}
            {state.ok && state.message ? (
              <p className="text-xs text-green-700 dark:text-green-400">{state.message}</p>
            ) : null}
          </form>
        ) : (
          <span className="text-xs text-zinc-500 dark:text-zinc-400">—</span>
        )}
      </td>
    </tr>
  );
}

export function AdminPaymentsPage(props: {
  connected: boolean;
  merchantId: string | null;
  locationId: string | null;
  connectedAt: string | null;
  platformFeeBps: number;
  squareConfigured: boolean;
  sandbox: boolean;
  flash?: "connected" | "error";
  errorCode?: string | null;
  payments: ShopPaymentRow[];
}) {
  const [disconnectState, disconnectAction, disconnectPending] = useActionState(
    disconnectSquare,
    {} as SquareConnectFormState,
  );

  const errorMessage = (() => {
    if (disconnectState.error) return disconnectState.error;
    if (props.flash !== "error") return null;
    switch (props.errorCode) {
      case "not_configured":
        return "Square is not configured on this server. Set SQUARE_APPLICATION_ID and SQUARE_APPLICATION_SECRET.";
      case "no_location":
        return "Your Square account has no active location.";
      case "oauth_failed":
        return "Square connection failed. Try again.";
      case "missing_code":
        return "Square did not return an authorization code.";
      default:
        return props.errorCode
          ? `Square connection error: ${props.errorCode}`
          : "Could not connect Square.";
    }
  })();

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Payments</h1>
        <p className={pageSubtitle}>
          Connect Square so members can pay for subscription plans. FreshBooked collects a{" "}
          {formatPlatformFeePercent(props.platformFeeBps)}% platform fee on each charge (set by
          platform admin).
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Square account</h2>
        <p className={cardText}>
          Members are billed on your Square account. Recurring charges run automatically each
          billing period.
        </p>

        {props.flash === "connected" ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">
            Square connected successfully.
          </p>
        ) : null}
        {errorMessage ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{errorMessage}</p>
        ) : null}
        {disconnectState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">Square disconnected.</p>
        ) : null}

        {props.connected ? (
          <div className="mt-4 space-y-3">
            <dl className="space-y-2 text-sm">
              <div>
                <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                  Status
                </dt>
                <dd className="mt-1 font-medium text-zinc-900 dark:text-zinc-50">Connected</dd>
              </div>
              {props.merchantId ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Merchant ID
                  </dt>
                  <dd className="mt-1 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    {props.merchantId}
                  </dd>
                </div>
              ) : null}
              {props.locationId ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Location ID
                  </dt>
                  <dd className="mt-1 font-mono text-xs text-zinc-700 dark:text-zinc-300">
                    {props.locationId}
                  </dd>
                </div>
              ) : null}
              {props.connectedAt ? (
                <div>
                  <dt className="text-xs font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
                    Connected
                  </dt>
                  <dd className="mt-1 text-zinc-700 dark:text-zinc-300">
                    {new Date(props.connectedAt).toLocaleString()}
                  </dd>
                </div>
              ) : null}
            </dl>
            <form action={disconnectAction}>
              <button type="submit" disabled={disconnectPending} className={btn}>
                {disconnectPending ? "Disconnecting…" : "Disconnect Square"}
              </button>
            </form>
          </div>
        ) : (
          <div className="mt-4 space-y-3">
            <p className="text-sm text-zinc-600 dark:text-zinc-400">Not connected.</p>
            {props.sandbox ? (
              <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900 dark:border-amber-900/50 dark:bg-amber-950/40 dark:text-amber-100">
                <p className="font-medium">Sandbox tip</p>
                <ol className="mt-2 list-decimal space-y-1 pl-4">
                  <li>
                    Open the{" "}
                    <a
                      href="https://developer.squareup.com/apps"
                      target="_blank"
                      rel="noreferrer"
                      className="underline underline-offset-2"
                    >
                      Square Developer Dashboard
                    </a>
                    , open your app, then open a Sandbox test account&apos;s{" "}
                    <span className="font-medium">Seller Dashboard</span> in another tab.
                  </li>
                  <li>Keep that Seller Dashboard tab open.</li>
                  <li>Come back here and click Connect Square.</li>
                </ol>
              </div>
            ) : null}
            {props.squareConfigured ? (
              <form action={startSquareOAuth}>
                <button type="submit" className={btn}>
                  Connect Square
                </button>
              </form>
            ) : (
              <p className="text-sm text-amber-700 dark:text-amber-400">
                Square app credentials are not configured for this environment yet.
              </p>
            )}
          </div>
        )}
      </section>

      <section className={card}>
        <h2 className={cardTitle}>Recent charges</h2>
        <p className={cardText}>
          Issue full or partial refunds for membership charges. Platform fees are returned
          proportionally by Square.
        </p>

        {props.payments.length === 0 ? (
          <p className="mt-4 text-sm text-zinc-600 dark:text-zinc-400">No charges yet.</p>
        ) : (
          <div className={`mt-4 ${tableWrap}`}>
            <table className="w-full min-w-[40rem] border-collapse text-left">
              <thead className={tableHead}>
                <tr>
                  <th className="px-3 py-2 font-medium">Member</th>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 font-medium">Amount</th>
                  <th className="px-3 py-2 font-medium">Status</th>
                  <th className="px-3 py-2 font-medium">Refund</th>
                </tr>
              </thead>
              <tbody>
                {props.payments.map((payment) => (
                  <PaymentRefundRow key={payment.id} payment={payment} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
