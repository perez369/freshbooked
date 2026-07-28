import {
  boundsForYmdInTimeZone,
  formatYmdInTimeZone,
  getDefaultShopTimeZone,
  zonedWallTimeToUtc,
} from "@/lib/timezone";

/** Calendar-day bounds in the given shop timezone. */
export function boundsForYmd(
  ymd: string,
  timeZone: string = getDefaultShopTimeZone(),
): { start: Date; end: Date } {
  return boundsForYmdInTimeZone(ymd, timeZone);
}

export function todayYmd(timeZone: string = getDefaultShopTimeZone()): string {
  return formatYmdInTimeZone(new Date(), timeZone);
}

export function formatYmd(
  date: Date,
  timeZone: string = getDefaultShopTimeZone(),
): string {
  return formatYmdInTimeZone(date, timeZone);
}

export function addDaysYmd(ymd: string, delta: number): string {
  const [y, m, d] = ymd.split("-").map(Number);
  if (!y || !m || !d) throw new Error("Invalid date");
  const dt = new Date(Date.UTC(y, m - 1, d + delta));
  return `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}-${String(dt.getUTCDate()).padStart(2, "0")}`;
}

/** Sunday-start week containing `ymd`. */
export function startOfWeekYmd(
  ymd: string,
  timeZone: string = getDefaultShopTimeZone(),
): string {
  const noon = zonedWallTimeToUtc(ymd, "12:00", timeZone);
  if (!noon) throw new Error("Invalid date");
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
  const dow = map[weekday] ?? 0;
  return addDaysYmd(ymd, -dow);
}

export function weekYmds(
  ymd: string,
  timeZone: string = getDefaultShopTimeZone(),
): string[] {
  const start = startOfWeekYmd(ymd, timeZone);
  return Array.from({ length: 7 }, (_, i) => addDaysYmd(start, i));
}
