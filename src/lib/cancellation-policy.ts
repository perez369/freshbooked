/** Customer-facing appointment cancellation policy. */
export const CANCELLATION_POLICIES = ["allow", "disallow", "require_approval"] as const;
export type CancellationPolicy = (typeof CANCELLATION_POLICIES)[number];

export function isCancellationPolicy(value: string): value is CancellationPolicy {
  return (CANCELLATION_POLICIES as readonly string[]).includes(value);
}

export function isWithinCancellationCutoff(
  startAt: Date,
  minHoursBefore: number,
  now: Date = new Date(),
): boolean {
  const hours = Math.max(0, Math.floor(minHoursBefore));
  if (hours <= 0) return true;
  const msUntil = startAt.getTime() - now.getTime();
  return msUntil >= hours * 60 * 60 * 1000;
}

export function cancellationCutoffMessage(minHoursBefore: number): string {
  const hours = Math.max(0, Math.floor(minHoursBefore));
  if (hours <= 0) return "Cancellations are no longer available for this appointment.";
  if (hours === 1) {
    return "Cancellations must be made at least 1 hour before the appointment.";
  }
  return `Cancellations must be made at least ${hours} hours before the appointment.`;
}
