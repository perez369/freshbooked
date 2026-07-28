import {
  dayOfWeekInTimeZone,
  getDefaultShopTimeZone,
  zonedWallTimeToUtc,
} from "@/lib/timezone";

export type ShopHoursDay = {
  dayOfWeek: number;
  enabled: boolean;
  startMinutes: number;
  endMinutes: number;
};

export type ExistingAppointmentBlock = {
  startAt: Date;
  durationMinutes: number;
};

export const DAY_LABELS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export const SLOT_INTERVAL_MINUTES = 15;

export const DEFAULT_SHOP_HOURS: ShopHoursDay[] = [
  { dayOfWeek: 0, enabled: false, startMinutes: 9 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 1, enabled: true, startMinutes: 9 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 2, enabled: true, startMinutes: 9 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 3, enabled: true, startMinutes: 9 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 4, enabled: true, startMinutes: 9 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 5, enabled: true, startMinutes: 9 * 60, endMinutes: 17 * 60 },
  { dayOfWeek: 6, enabled: true, startMinutes: 9 * 60, endMinutes: 15 * 60 },
];

export function minutesToTime(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}`;
}

export function timeToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

export function parseYmd(ymd: string): { y: number; m: number; d: number } | null {
  const [y, mo, d] = ymd.split("-").map(Number);
  if (!y || !mo || !d) return null;
  return { y, m: mo, d };
}

/** Wall-clock date+time in the shop timezone → absolute Instant. */
export function dateFromYmdTime(
  ymd: string,
  time: string,
  timeZone: string = getDefaultShopTimeZone(),
): Date | null {
  return zonedWallTimeToUtc(ymd, time, timeZone);
}

export function appointmentsOverlap(
  startA: Date,
  durationA: number,
  startB: Date,
  durationB: number,
): boolean {
  const endA = startA.getTime() + durationA * 60_000;
  const endB = startB.getTime() + durationB * 60_000;
  return startA.getTime() < endB && endA > startB.getTime();
}

export function computeAvailableSlots(params: {
  dateYmd: string;
  serviceDurationMinutes: number;
  shopHours: ShopHoursDay[];
  existingAppointments: ExistingAppointmentBlock[];
  timeZone?: string;
  slotIntervalMinutes?: number;
  now?: Date;
}): string[] {
  const {
    dateYmd,
    serviceDurationMinutes,
    shopHours,
    existingAppointments,
    timeZone = getDefaultShopTimeZone(),
    slotIntervalMinutes = SLOT_INTERVAL_MINUTES,
    now = new Date(),
  } = params;

  if (!parseYmd(dateYmd) || serviceDurationMinutes < 1) return [];

  const day = dayOfWeekInTimeZone(dateYmd, timeZone);
  const hours = shopHours.find((h) => h.dayOfWeek === day);
  if (!hours?.enabled) return [];

  const latestStart = hours.endMinutes - serviceDurationMinutes;
  if (latestStart < hours.startMinutes) return [];

  const slots: string[] = [];
  for (let minute = hours.startMinutes; minute <= latestStart; minute += slotIntervalMinutes) {
    const startAt = dateFromYmdTime(dateYmd, minutesToTime(minute), timeZone);
    if (!startAt || startAt.getTime() < now.getTime()) continue;

    const conflicts = existingAppointments.some((apt) =>
      appointmentsOverlap(startAt, serviceDurationMinutes, apt.startAt, apt.durationMinutes),
    );
    if (!conflicts) {
      slots.push(minutesToTime(minute));
    }
  }

  return slots;
}
