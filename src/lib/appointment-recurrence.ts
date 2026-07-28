import { addDaysYmd } from "@/lib/date-bounds";
import { dateFromYmdTime } from "@/lib/availability";

export const RECURRENCE_OCCURRENCE_COUNTS = [4, 8, 12] as const;
export type RecurrenceOccurrenceCount = (typeof RECURRENCE_OCCURRENCE_COUNTS)[number];

export type RecurrenceMode = "none" | "weekly";
export type WeeklyRecurrenceRangeMode = "count" | "end_date";

export function parseRecurrenceMode(raw: string): RecurrenceMode {
  return raw === "weekly" ? "weekly" : "none";
}

export function parseOccurrenceCount(raw: string): RecurrenceOccurrenceCount | null {
  const n = Number.parseInt(raw, 10);
  if (n === 4 || n === 8 || n === 12) return n;
  return null;
}

export function parseWeeklyRecurrenceRangeMode(raw: string): WeeklyRecurrenceRangeMode {
  return raw === "end_date" ? "end_date" : "count";
}

/** Weekly series start times from first date+time in shop timezone. */
export function computeWeeklySeriesStartTimes(params: {
  dateYmd: string;
  time: string;
  timeZone: string;
  occurrenceCount: RecurrenceOccurrenceCount;
  intervalWeeks?: number;
}): Date[] {
  const { dateYmd, time, timeZone, occurrenceCount, intervalWeeks = 1 } = params;
  const weekStep = intervalWeeks * 7;
  const starts: Date[] = [];

  for (let i = 0; i < occurrenceCount; i++) {
    const ymd = addDaysYmd(dateYmd, i * weekStep);
    const startAt = dateFromYmdTime(ymd, time, timeZone);
    if (!startAt) {
      throw new Error("Invalid date or time for recurrence.");
    }
    starts.push(startAt);
  }

  return starts;
}

/** Weekly series start times from first date+time through end date (inclusive). */
export function computeWeeklySeriesStartTimesByEndDate(params: {
  dateYmd: string;
  time: string;
  endDateYmd: string;
  timeZone: string;
  intervalWeeks?: number;
  maxOccurrences?: number;
}): Date[] {
  const {
    dateYmd,
    time,
    endDateYmd,
    timeZone,
    intervalWeeks = 1,
    maxOccurrences = 104,
  } = params;

  if (endDateYmd < dateYmd) {
    return [];
  }

  const weekStep = intervalWeeks * 7;
  const starts: Date[] = [];
  let ymd = dateYmd;

  while (ymd <= endDateYmd) {
    const startAt = dateFromYmdTime(ymd, time, timeZone);
    if (!startAt) {
      throw new Error("Invalid date or time for recurrence.");
    }
    starts.push(startAt);
    if (starts.length > maxOccurrences) {
      throw new Error("Too many recurring appointments.");
    }
    ymd = addDaysYmd(ymd, weekStep);
  }

  return starts;
}
