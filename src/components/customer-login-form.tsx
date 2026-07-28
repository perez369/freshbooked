"use client";

import { useActionState } from "react";
import {
  requestCustomerLoginCode,
  verifyCustomerLoginCodeAction,
  type CustomerAuthFormState,
} from "@/app/actions/customer-auth";
import { isContentCreatorMerchant, type MerchantType } from "@/lib/merchant-types";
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

export function CustomerLoginForm(props: {
  shopName: string;
  merchantType: MerchantType;
  nextPath?: string;
}) {
  const isCreator = isContentCreatorMerchant(props.merchantType);
  const nextPath =
    props.nextPath && props.nextPath.startsWith("/") && !props.nextPath.startsWith("//")
      ? props.nextPath
      : "";
  const [requestState, requestAction, requestPending] = useActionState(
    requestCustomerLoginCode,
    {} as CustomerAuthFormState,
  );
  const [verifyState, verifyAction, verifyPending] = useActionState(
    verifyCustomerLoginCodeAction,
    {} as CustomerAuthFormState,
  );

  const showCodeStep =
    requestState.step === "code" ||
    verifyState.step === "code" ||
    Boolean(requestState.ok);

  const emailForCode = verifyState.email ?? requestState.email ?? "";

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Member sign in</h1>
        <p className={pageSubtitle}>
          {isCreator
            ? `Sign in to ${props.shopName} to access your subscribed content and calendar feed.`
            : `Sign in to ${props.shopName} to see your appointments and subscribe to your calendar feed.`}
        </p>
      </div>

      <section className={`max-w-md ${card}`}>
        {!showCodeStep ? (
          <>
            <h2 className={cardTitle}>Email</h2>
            <p className={cardText}>
              We&apos;ll email you a one-time code. No password needed.
            </p>
            <form action={requestAction} className="mt-4 space-y-4">
              <label className="block">
                <span className={labelUpper}>Email</span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className={input}
                  placeholder="you@example.com"
                />
              </label>
              {requestState.error ? (
                <p className="text-sm text-red-600 dark:text-red-400">{requestState.error}</p>
              ) : null}
              <button type="submit" disabled={requestPending} className={btn}>
                {requestPending ? "Sending…" : "Send code"}
              </button>
            </form>
          </>
        ) : (
          <>
            <h2 className={cardTitle}>Enter code</h2>
            <p className={cardText}>
              Check your inbox for a 6-digit code sent to{" "}
              <span className="font-medium text-zinc-900 dark:text-zinc-100">{emailForCode}</span>.
            </p>
            <form action={verifyAction} className="mt-4 space-y-4">
              <input type="hidden" name="email" value={emailForCode} />
              {nextPath ? <input type="hidden" name="next" value={nextPath} /> : null}
              <label className="block">
                <span className={labelUpper}>Code</span>
                <input
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  required
                  maxLength={6}
                  className={input}
                  placeholder="123456"
                />
              </label>
              {verifyState.error ? (
                <p className="text-sm text-red-600 dark:text-red-400">{verifyState.error}</p>
              ) : null}
              <button type="submit" disabled={verifyPending} className={btn}>
                {verifyPending ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
