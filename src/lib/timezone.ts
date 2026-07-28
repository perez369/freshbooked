/** Fallback when a shop has no timezone (or before migration). */
export function getDefaultShopTimeZone(): string {
  const raw =
    process.env.NEXT_PUBLIC_SHOP_TIMEZONE?.trim() ||
    process.env.SHOP_TIMEZONE?.trim() ||
    process.env.DEFAULT_SHOP_TIMEZONE?.trim() ||
    "America/New_York";
  return raw;
}

/** @deprecated Prefer shop.timezone; kept for callers without a shop context. */
export function getShopTimeZone(): string {
  return getDefaultShopTimeZone();
}

export const COMMON_SHOP_TIMEZONES: { value: string; label: string }[] = [
  { value: "America/New_York", label: "Eastern Time (US)" },
  { value: "America/Chicago", label: "Central Time (US)" },
  { value: "America/Denver", label: "Mountain Time (US)" },
  { value: "America/Phoenix", label: "Arizona (no DST)" },
  { value: "America/Los_Angeles", label: "Pacific Time (US)" },
  { value: "America/Anchorage", label: "Alaska Time" },
  { value: "Pacific/Honolulu", label: "Hawaii Time" },
  { value: "America/Toronto", label: "Toronto" },
  { value: "America/Vancouver", label: "Vancouver" },
  { value: "America/Mexico_City", label: "Mexico City" },
  { value: "America/Bogota", label: "Bogotá" },
  { value: "America/Sao_Paulo", label: "São Paulo" },
  { value: "Europe/London", label: "London" },
  { value: "Europe/Paris", label: "Paris" },
  { value: "Europe/Berlin", label: "Berlin" },
  { value: "Asia/Dubai", label: "Dubai" },
  { value: "Asia/Kolkata", label: "India" },
  { value: "Asia/Singapore", label: "Singapore" },
  { value: "Asia/Tokyo", label: "Tokyo" },
  { value: "Australia/Sydney", label: "Sydney" },
  { value: "Pacific/Auckland", label: "Auckland" },
  { value: "UTC", label: "UTC" },
];

export function isValidTimeZone(timeZone: string): boolean {
  try {
    Intl.DateTimeFormat("en-US", { timeZone }).format(new Date());
    return true;
  } catch {
    return false;
  }
}

export function normalizeShopTimeZone(timeZone: string | null | undefined): string {
  const raw = timeZone?.trim();
  if (raw && isValidTimeZone(raw)) return raw;
  return getDefaultShopTimeZone();
}

type ZonedParts = {
  year: number;
  month: number;
  day: number;
  hour: number;
  minute: number;
  second: number;
};

function parseYmd(ymd: string): { y: number; m: number; d: number } | null {
  const [y, mo, d] = ymd.split("-").map(Number);
  if (!y || !mo || !d) return null;
  return { y, m: mo, d };
}

function timeToMinutes(time: string): number | null {
  const match = /^(\d{1,2}):(\d{2})$/.exec(time.trim());
  if (!match) return null;
  const h = Number.parseInt(match[1], 10);
  const m = Number.parseInt(match[2], 10);
  if (h < 0 || h > 23 || m < 0 || m > 59) return null;
  return h * 60 + m;
}

function getZonedParts(date: Date, timeZone: string): ZonedParts {
  const fmt = new Intl.DateTimeFormat("en-US", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });
  const map: Partial<Record<Intl.DateTimeFormatPartTypes, string>> = {};
  for (const part of fmt.formatToParts(date)) {
    if (part.type !== "literal") map[part.type] = part.value;
  }
  let hour = Number(map.hour);
  if (hour === 24) hour = 0;
  return {
    year: Number(map.year),
    month: Number(map.month),
    day: Number(map.day),
    hour,
    minute: Number(map.minute),
    second: Number(map.second),
  };
}

function addOneCalendarDay(ymd: string): string {
  const parts = parseYmd(ymd);
  if (!parts) throw new Error("Invalid date");
  const dt = new Date(Date.UTC(parts.y, parts.m - 1, parts.d + 1));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

/**
 * Interpret a wall-clock date + time in `timeZone` as an absolute UTC Date.
 * Avoids depending on the server process timezone (UTC on Vercel).
 */
export function zonedWallTimeToUtc(
  ymd: string,
  time: string,
  timeZone: string = getDefaultShopTimeZone(),
): Date | null {
  const parts = parseYmd(ymd);
  const minutes = timeToMinutes(time);
  if (!parts || minutes === null) return null;
  const hour = Math.floor(minutes / 60);
  const minute = minutes % 60;

  let utcMs = Date.UTC(parts.y, parts.m - 1, parts.d, hour, minute, 0, 0);
  for (let i = 0; i < 4; i++) {
    const seen = getZonedParts(new Date(utcMs), timeZone);
    const seenAsUtc = Date.UTC(
      seen.year,
      seen.month - 1,
      seen.day,
      seen.hour,
      seen.minute,
      seen.second,
    );
    const wantedAsUtc = Date.UTC(parts.y, parts.m - 1, parts.d, hour, minute, 0);
    const diff = wantedAsUtc - seenAsUtc;
    utcMs += diff;
    if (diff === 0) break;
  }
  return new Date(utcMs);
}

export function formatYmdInTimeZone(
  date: Date,
  timeZone: string = getDefaultShopTimeZone(),
): string {
  const p = getZonedParts(date, timeZone);
  return `${p.year}-${String(p.month).padStart(2, "0")}-${String(p.day).padStart(2, "0")}`;
}

export function formatTimeInputInTimeZone(
  date: Date,
  timeZone: string = getDefaultShopTimeZone(),
): string {
  const p = getZonedParts(date, timeZone);
  return `${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}`;
}

export function minutesFromMidnightInTimeZone(
  date: Date,
  timeZone: string = getDefaultShopTimeZone(),
): number {
  const p = getZonedParts(date, timeZone);
  return p.hour * 60 + p.minute;
}

export function formatTimeInTimeZone(
  date: Date,
  timeZone: string = getDefaultShopTimeZone(),
): string {
  return date.toLocaleTimeString("en-US", {
    timeZone,
    hour: "numeric",
    minute: "2-digit",
  });
}

export function dayOfWeekInTimeZone(
  ymd: string,
  timeZone: string = getDefaultShopTimeZone(),
): number {
  const noon = zonedWallTimeToUtc(ymd, "12:00", timeZone);
  if (!noon) return 0;
  const weekday = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
  }).format(noon);
  const map: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  return map[weekday] ?? 0;
}

/** Inclusive start / end instants for a calendar day in the given timezone. */
export function boundsForYmdInTimeZone(
  ymd: string,
  timeZone: string = getDefaultShopTimeZone(),
): { start: Date; end: Date } {
  const start = zonedWallTimeToUtc(ymd, "00:00", timeZone);
  if (!start) throw new Error("Invalid date");
  const nextStart = zonedWallTimeToUtc(addOneCalendarDay(ymd), "00:00", timeZone);
  if (!nextStart) throw new Error("Invalid date");
  return { start, end: new Date(nextStart.getTime() - 1) };
}
