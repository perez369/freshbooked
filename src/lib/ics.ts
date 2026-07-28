/** Build a minimal iCalendar (ICS) document. */

function pad(n: number) {
  return String(n).padStart(2, "0");
}

/** Format a Date as UTC iCal DATETIME (YYYYMMDDTHHMMSSZ). */
export function formatIcsUtc(date: Date): string {
  return (
    `${date.getUTCFullYear()}${pad(date.getUTCMonth() + 1)}${pad(date.getUTCDate())}` +
    `T${pad(date.getUTCHours())}${pad(date.getUTCMinutes())}${pad(date.getUTCSeconds())}Z`
  );
}

function escapeIcsText(value: string): string {
  return value
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r\n|\n|\r/g, "\\n");
}

export type IcsEvent = {
  uid: string;
  title: string;
  description?: string | null;
  location?: string | null;
  startAt: Date;
  endAt: Date;
  stamp?: Date;
};

export function buildIcsCalendar(params: {
  calendarName: string;
  events: IcsEvent[];
  /** How often clients should refresh (iCal DURATION). Default hourly. */
  refreshInterval?: string;
}): string {
  const { calendarName, events, refreshInterval = "PT1H" } = params;
  const lines: string[] = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//FreshBooked//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    `X-WR-CALNAME:${escapeIcsText(calendarName)}`,
    // RFC 7986 — many clients default to ~weekly without this
    `REFRESH-INTERVAL;VALUE=DURATION:${refreshInterval}`,
    `X-PUBLISHED-TTL:${refreshInterval}`,
  ];

  for (const event of events) {
    const stamp = event.stamp ?? new Date();
    lines.push("BEGIN:VEVENT");
    lines.push(`UID:${escapeIcsText(event.uid)}`);
    lines.push(`DTSTAMP:${formatIcsUtc(stamp)}`);
    lines.push(`DTSTART:${formatIcsUtc(event.startAt)}`);
    lines.push(`DTEND:${formatIcsUtc(event.endAt)}`);
    lines.push(`SUMMARY:${escapeIcsText(event.title)}`);
    if (event.description) {
      lines.push(`DESCRIPTION:${escapeIcsText(event.description)}`);
    }
    if (event.location) {
      lines.push(`LOCATION:${escapeIcsText(event.location)}`);
    }
    lines.push("END:VEVENT");
  }

  lines.push("END:VCALENDAR");
  return `${lines.join("\r\n")}\r\n`;
}
