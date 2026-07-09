"use client";

import { useActionState } from "react";
import {
  requestOwnerLoginCode,
  verifyOwnerLoginCodeAction,
  type OwnerAuthFormState,
} from "@/app/actions/owner-auth";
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

export function OwnerLoginForm(props: { shopName: string }) {
  const [requestState, requestAction, requestPending] = useActionState(
    requestOwnerLoginCode,
    {} as OwnerAuthFormState,
  );
  const [verifyState, verifyAction, verifyPending] = useActionState(
    verifyOwnerLoginCodeAction,
    {} as OwnerAuthFormState,
  );

  const showCodeStep =
    requestState.step === "code" ||
    verifyState.step === "code" ||
    Boolean(requestState.ok);

  const emailForCode = verifyState.email ?? requestState.email ?? "";

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Admin sign in</h1>
        <p className={pageSubtitle}>
          Sign in to manage {props.shopName}. We&apos;ll email you a one-time code.
        </p>
      </div>

      <section className={`max-w-md ${card}`}>
        {!showCodeStep ? (
          <>
            <h2 className={cardTitle}>Email</h2>
            <p className={cardText}>
              Enter the owner email for this shop. Only that address can access admin.
            </p>
            <form action={requestAction} className="mt-3 space-y-3">
              <label>
                <span className={labelUpper}>Email</span>
                <input
                  name="email"
                  type="email"
                  required
                  autoComplete="email"
                  className={input}
                  placeholder="owner@yourshop.com"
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
              <span className="font-medium text-zinc-900 dark:text-zinc-100">
                {emailForCode}
              </span>
              .
            </p>
            <form action={verifyAction} className="mt-3 space-y-3">
              <input type="hidden" name="email" value={emailForCode} />
              <label>
                <span className={labelUpper}>Code</span>
                <input
                  name="code"
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]{6}"
                  maxLength={6}
                  required
                  autoComplete="one-time-code"
                  className={input}
                  placeholder="000000"
                />
              </label>
              {verifyState.error ? (
                <p className="text-sm text-red-600 dark:text-red-400">{verifyState.error}</p>
              ) : null}
              <button type="submit" disabled={verifyPending} className={btn}>
                {verifyPending ? "Verifying…" : "Sign in"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
