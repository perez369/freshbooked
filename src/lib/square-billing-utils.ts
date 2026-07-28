import type { PlanInterval } from "@/lib/merchant-types";
import { isPlanInterval } from "@/lib/merchant-types";

export const MAX_PLATFORM_FEE_BPS = 9000;

export function platformFeeCents(amountCents: number, platformFeeBps: number): number {
  const bps = Math.max(0, Math.min(MAX_PLATFORM_FEE_BPS, platformFeeBps));
  if (amountCents <= 0 || bps <= 0) return 0;
  return Math.min(amountCents - 1, Math.floor((amountCents * bps) / 10_000));
}

export function addBillingPeriod(from: Date, interval: string): Date {
  const d = new Date(from);
  const planInterval: PlanInterval = isPlanInterval(interval) ? interval : "month";
  if (planInterval === "year") {
    d.setUTCFullYear(d.getUTCFullYear() + 1);
  } else {
    d.setUTCMonth(d.getUTCMonth() + 1);
  }
  return d;
}

export function parsePlatformFeePercentInput(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return 0;
  const n = Number(trimmed);
  if (!Number.isFinite(n) || n < 0 || n > 90) return null;
  return Math.round(n * 100);
}

export function formatPlatformFeePercent(bps: number): string {
  return (bps / 100).toFixed(bps % 100 === 0 ? 0 : 2);
}
