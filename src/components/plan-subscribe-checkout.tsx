"use client";

import { useEffect, useRef, useState } from "react";
import { subscribeWithSquareCard } from "@/app/actions/subscriptions";
import { btn } from "@/lib/ui-classes";

type Props = {
  planId: string;
  planName: string;
  priceLabel: string;
  applicationId: string;
  locationId: string;
  scriptSrc: string;
  buttonLabel: string;
};

type SquareCardStyle = Record<string, Record<string, string>>;

type SquareCard = {
  attach: (selector: string) => Promise<void>;
  tokenize: () => Promise<{
    status: string;
    token?: string;
    errors?: { message?: string }[];
  }>;
  destroy: () => Promise<void>;
};

declare global {
  interface Window {
    Square?: {
      payments: (
        applicationId: string,
        locationId: string,
      ) => Promise<{
        card: (options?: { style?: SquareCardStyle }) => Promise<SquareCard>;
      }>;
    };
  }
}

/** Match app zinc palette (globals.css prefers-color-scheme dark). */
function squareCardStyle(dark: boolean): SquareCardStyle {
  if (dark) {
    return {
      ".input-container": {
        borderColor: "#3f3f46",
        borderRadius: "8px",
        borderWidth: "1px",
      },
      ".input-container.is-focus": {
        borderColor: "#a1a1aa",
      },
      ".input-container.is-error": {
        borderColor: "#f87171",
      },
      ".message-text": {
        color: "#a1a1aa",
      },
      ".message-icon": {
        color: "#a1a1aa",
      },
      ".message-text.is-error": {
        color: "#f87171",
      },
      ".message-icon.is-error": {
        color: "#f87171",
      },
      input: {
        backgroundColor: "#09090b",
        color: "#fafafa",
        fontSize: "14px",
      },
      "input::placeholder": {
        color: "#71717a",
      },
      "input.is-focus::placeholder": {
        color: "#71717a",
      },
      "input.is-error": {
        color: "#f87171",
      },
    };
  }

  return {
    ".input-container": {
      borderColor: "#d4d4d8",
      borderRadius: "8px",
      borderWidth: "1px",
    },
    ".input-container.is-focus": {
      borderColor: "#71717a",
    },
    ".input-container.is-error": {
      borderColor: "#dc2626",
    },
    ".message-text": {
      color: "#71717a",
    },
    ".message-icon": {
      color: "#71717a",
    },
    ".message-text.is-error": {
      color: "#dc2626",
    },
    ".message-icon.is-error": {
      color: "#dc2626",
    },
    input: {
      backgroundColor: "#fafafa",
      color: "#18181b",
      fontSize: "14px",
    },
    "input::placeholder": {
      color: "#71717a",
    },
    "input.is-focus::placeholder": {
      color: "#71717a",
    },
    "input.is-error": {
      color: "#dc2626",
    },
  };
}

function prefersDarkMode(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

function loadSquareScript(src: string): Promise<void> {
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${src}"]`);
  if (existing) {
    if (window.Square) return Promise.resolve();
    return new Promise((resolve, reject) => {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Square.js failed to load")));
    });
  }
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = src;
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Square.js failed to load"));
    document.head.appendChild(script);
  });
}

export function PlanSubscribeCheckout(props: Props) {
  const { planId, planName, priceLabel, applicationId, locationId, scriptSrc, buttonLabel } =
    props;
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const cardRef = useRef<SquareCard | null>(null);
  const containerId = `square-card-${planId}`;
  const [darkMode, setDarkMode] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const sync = () => setDarkMode(mq.matches);
    sync();
    mq.addEventListener("change", sync);
    return () => mq.removeEventListener("change", sync);
  }, []);

  useEffect(() => {
    if (!open) return;
    let cancelled = false;

    async function mount() {
      setReady(false);
      setError(null);
      try {
        await loadSquareScript(scriptSrc);
        if (cancelled || !window.Square) return;
        const payments = await window.Square.payments(applicationId, locationId);
        const card = await payments.card({
          style: squareCardStyle(darkMode || prefersDarkMode()),
        });
        await card.attach(`#${containerId}`);
        if (cancelled) {
          await card.destroy();
          return;
        }
        cardRef.current = card;
        setReady(true);
      } catch (e) {
        if (!cancelled) {
          setError(e instanceof Error ? e.message : "Could not load card form.");
        }
      }
    }

    void mount();

    return () => {
      cancelled = true;
      const card = cardRef.current;
      cardRef.current = null;
      if (card) void card.destroy();
    };
  }, [open, applicationId, locationId, scriptSrc, containerId, darkMode]);

  async function onPay() {
    if (!cardRef.current) return;
    setPending(true);
    setError(null);
    try {
      const result = await cardRef.current.tokenize();
      if (result.status !== "OK" || !result.token) {
        setError(result.errors?.[0]?.message || "Card could not be verified.");
        setPending(false);
        return;
      }
      const res = await subscribeWithSquareCard({
        planId,
        sourceId: result.token,
      });
      if (res.error) {
        setError(res.error);
        setPending(false);
        return;
      }
      setOk(true);
      setOpen(false);
      window.location.reload();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Payment failed.");
      setPending(false);
    }
  }

  if (ok) {
    return <p className="mt-3 text-sm text-green-700 dark:text-green-400">Membership updated.</p>;
  }

  return (
    <div className="mt-4 space-y-3">
      {!open ? (
        <button type="button" className={btn} onClick={() => setOpen(true)}>
          {buttonLabel}
        </button>
      ) : (
        <div className="space-y-3 rounded-xl border border-zinc-200 bg-zinc-50 p-3 dark:border-zinc-800 dark:bg-zinc-950">
          <p className="text-sm text-zinc-700 dark:text-zinc-300">
            Subscribe to <span className="font-medium">{planName}</span> — {priceLabel}
          </p>
          <div id={containerId} className="min-h-[90px]" />
          {error ? <p className="text-sm text-red-600 dark:text-red-400">{error}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className={btn}
              disabled={!ready || pending}
              onClick={() => void onPay()}
            >
              {pending ? "Processing…" : `Pay ${priceLabel}`}
            </button>
            <button
              type="button"
              className={btn}
              disabled={pending}
              onClick={() => {
                setOpen(false);
                setError(null);
              }}
            >
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
