"use client";

import type { ShopHoursDay } from "@/lib/availability";
import { minutesToTime } from "@/lib/availability";
import { addDaysYmd, startOfWeekYmd, weekYmds } from "@/lib/date-bounds";
import {
  dayOfWeekInTimeZone,
  formatTimeInTimeZone,
  formatYmdInTimeZone,
  minutesFromMidnightInTimeZone,
} from "@/lib/timezone";

type Stylist = { id: string; name: string };
type Service = {
  id: string;
  name: string;
  durationMinutes: number;
  priceCents: number;
};
export type CalendarAppointment = {
  id: string;
  clientName: string;
  phone: string | null;
  notes: string | null;
  startAt: string;
  cancelRequestedAt?: string | null;
  stylist: Stylist;
  service: Service;
};

export type ScheduleViewMode = "list" | "day" | "week";

const PX_PER_MINUTE = 1.1;
const DEFAULT_START = 9 * 60;
const DEFAULT_END = 17 * 60;
const CALENDAR_BOTTOM_PADDING_PX = 18;

const STYLIST_COLORS = [
  "border-sky-400/70 bg-sky-100 text-sky-950 dark:border-sky-600/60 dark:bg-sky-950/70 dark:text-sky-100",
  "border-emerald-400/70 bg-emerald-100 text-emerald-950 dark:border-emerald-600/60 dark:bg-emerald-950/70 dark:text-emerald-100",
  "border-amber-400/70 bg-amber-100 text-amber-950 dark:border-amber-600/60 dark:bg-amber-950/70 dark:text-amber-100",
  "border-rose-400/70 bg-rose-100 text-rose-950 dark:border-rose-600/60 dark:bg-rose-950/70 dark:text-rose-100",
  "border-violet-400/70 bg-violet-100 text-violet-950 dark:border-violet-600/60 dark:bg-violet-950/70 dark:text-violet-100",
  "border-cyan-400/70 bg-cyan-100 text-cyan-950 dark:border-cyan-600/60 dark:bg-cyan-950/70 dark:text-cyan-100",
  "border-orange-400/70 bg-orange-100 text-orange-950 dark:border-orange-600/60 dark:bg-orange-950/70 dark:text-orange-100",
  "border-teal-400/70 bg-teal-100 text-teal-950 dark:border-teal-600/60 dark:bg-teal-950/70 dark:text-teal-100",
];

function stylistColor(stylistId: string, stylists: Stylist[]) {
  const idx = Math.max(
    0,
    stylists.findIndex((s) => s.id === stylistId),
  );
  return STYLIST_COLORS[idx % STYLIST_COLORS.length];
}

function minutesFromMidnight(iso: string, timeZone: string) {
  return minutesFromMidnightInTimeZone(new Date(iso), timeZone);
}

function ymdFromIso(iso: string, timeZone: string) {
  return formatYmdInTimeZone(new Date(iso), timeZone);
}

function formatTime(iso: string, timeZone: string) {
  return formatTimeInTimeZone(new Date(iso), timeZone);
}

function hoursForYmd(ymd: string, shopHours: ShopHoursDay[], timeZone: string) {
  const dow = dayOfWeekInTimeZone(ymd, timeZone);
  return shopHours.find((h) => h.dayOfWeek === dow) ?? null;
}

function gridBounds(
  ymds: string[],
  shopHours: ShopHoursDay[],
  appointments: CalendarAppointment[],
  timeZone: string,
) {
  let start = Number.POSITIVE_INFINITY;
  let end = Number.NEGATIVE_INFINITY;

  for (const ymd of ymds) {
    const hours = hoursForYmd(ymd, shopHours, timeZone);
    if (hours?.enabled) {
      start = Math.min(start, hours.startMinutes);
      end = Math.max(end, hours.endMinutes);
    }
  }

  for (const a of appointments) {
    const s = minutesFromMidnight(a.startAt, timeZone);
    const e = s + a.service.durationMinutes;
    start = Math.min(start, s);
    end = Math.max(end, e);
  }

  if (!Number.isFinite(start) || !Number.isFinite(end) || end <= start) {
    return { start: DEFAULT_START, end: DEFAULT_END };
  }

  start = Math.floor(start / 60) * 60;
  end = Math.ceil(end / 60) * 60;
  return { start, end };
}

function hourMarks(start: number, end: number) {
  const marks: number[] = [];
  for (let m = start; m <= end; m += 60) marks.push(m);
  return marks;
}

function formatHourLabel(minutes: number) {
  const h = Math.floor(minutes / 60);
  const suffix = h >= 12 ? "PM" : "AM";
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12} ${suffix}`;
}

function dayColumnLabel(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

function AppointmentBlock(props: {
  appointment: CalendarAppointment;
  top: number;
  height: number;
  colorClass: string;
  timeZone: string;
  compact?: boolean;
  showStylist?: boolean;
  onSelect: (a: CalendarAppointment) => void;
}) {
  const { appointment: a, top, height, colorClass, timeZone, compact, showStylist, onSelect } =
    props;
  const timeLabel = formatTime(a.startAt, timeZone);
  return (
    <button
      type="button"
      onClick={() => onSelect(a)}
      title={`${a.clientName} · ${a.service.name} · ${timeLabel}${a.cancelRequestedAt ? " · Cancel requested" : ""}`}
      className={`absolute right-0.5 left-0.5 overflow-hidden rounded-md border px-1.5 py-1 text-left shadow-sm transition hover:brightness-95 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-zinc-400 dark:hover:brightness-110 ${
        a.cancelRequestedAt
          ? "border-amber-500/80 bg-amber-100 text-amber-950 dark:border-amber-500/70 dark:bg-amber-950/80 dark:text-amber-50"
          : colorClass
      }`}
      style={{ top, height: Math.max(height, 22) }}
    >
      <p className="truncate text-[11px] font-semibold leading-tight">{a.clientName}</p>
      {!compact || height >= 40 ? (
        <p className="truncate text-[10px] leading-tight opacity-80">
          {timeLabel}
          {showStylist ? ` · ${a.stylist.name}` : ""}
        </p>
      ) : null}
      {height >= 56 ? (
        <p className="mt-0.5 truncate text-[10px] leading-tight opacity-70">
          {a.cancelRequestedAt ? "Cancel requested · " : ""}
          {a.service.name}
        </p>
      ) : null}
    </button>
  );
}

function TimeGrid(props: {
  columns: { key: string; label: string; subtitle?: string; closed?: boolean }[];
  appointmentsByColumn: Map<string, CalendarAppointment[]>;
  gridStart: number;
  gridEnd: number;
  stylists: Stylist[];
  timeZone: string;
  colorBy: "stylist" | "column";
  showStylistOnBlock?: boolean;
  onSelect: (a: CalendarAppointment) => void;
  onColumnHeaderClick?: (key: string) => void;
  activeColumnKey?: string;
}) {
  const {
    columns,
    appointmentsByColumn,
    gridStart,
    gridEnd,
    stylists,
    timeZone,
    colorBy,
    showStylistOnBlock,
    onSelect,
    onColumnHeaderClick,
    activeColumnKey,
  } = props;

  const contentHeight = (gridEnd - gridStart) * PX_PER_MINUTE;
  const height = contentHeight + CALENDAR_BOTTOM_PADDING_PX;
  const marks = hourMarks(gridStart, gridEnd);

  return (
    <div>
      <div
        className="min-w-full"
        style={{
          display: "grid",
          gridTemplateColumns: `3.5rem repeat(${columns.length}, minmax(7.5rem, 1fr))`,
        }}
      >
        <div className="sticky left-0 z-10 border-b border-zinc-200 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-950/80" />
        {columns.map((col) => (
          <div
            key={col.key}
            className={`border-b border-l border-zinc-200 px-2 py-2 text-center dark:border-zinc-800 ${
              activeColumnKey === col.key ? "bg-zinc-100 dark:bg-zinc-800/60" : "bg-zinc-50/80 dark:bg-zinc-950/40"
            }`}
          >
            {onColumnHeaderClick ? (
              <button
                type="button"
                onClick={() => onColumnHeaderClick(col.key)}
                className="w-full text-center"
              >
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">{col.label}</p>
                {col.subtitle ? (
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400">{col.subtitle}</p>
                ) : null}
              </button>
            ) : (
              <>
                <p className="text-xs font-semibold text-zinc-900 dark:text-zinc-50">{col.label}</p>
                {col.subtitle ? (
                  <p className="text-[10px] text-zinc-500 dark:text-zinc-400">{col.subtitle}</p>
                ) : null}
              </>
            )}
            {col.closed ? (
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-zinc-400">
                Closed
              </p>
            ) : null}
          </div>
        ))}

        <div
          className="relative sticky left-0 z-10 border-r border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900"
          style={{ height }}
        >
          {marks.map((m) => (
            <div
              key={m}
              className="absolute right-1 text-[10px] font-medium text-zinc-500 dark:text-zinc-400"
              style={{ top: (m - gridStart) * PX_PER_MINUTE + 2 }}
            >
              {formatHourLabel(m)}
            </div>
          ))}
        </div>

        {columns.map((col) => {
          const items = appointmentsByColumn.get(col.key) ?? [];
          return (
            <div
              key={col.key}
              className={`relative border-l border-zinc-100 dark:border-zinc-800/80 ${
                col.closed ? "bg-zinc-50/60 dark:bg-zinc-950/30" : ""
              }`}
              style={{ height }}
            >
              {marks.map((m) => (
                <div
                  key={m}
                  className="pointer-events-none absolute right-0 left-0 border-t border-zinc-100 dark:border-zinc-800/80"
                  style={{ top: (m - gridStart) * PX_PER_MINUTE }}
                />
              ))}
              {items.map((a) => {
                const startMin = minutesFromMidnight(a.startAt, timeZone);
                const top = (startMin - gridStart) * PX_PER_MINUTE;
                const blockHeight = a.service.durationMinutes * PX_PER_MINUTE;
                const colorClass =
                  colorBy === "stylist"
                    ? stylistColor(a.stylist.id, stylists)
                    : stylistColor(col.key, stylists);
                return (
                  <AppointmentBlock
                    key={a.id}
                    appointment={a}
                    top={top}
                    height={blockHeight}
                    colorClass={colorClass}
                    timeZone={timeZone}
                    compact={columns.length > 4}
                    showStylist={showStylistOnBlock}
                    onSelect={onSelect}
                  />
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function ScheduleCalendar(props: {
  view: "day" | "week";
  dateYmd: string;
  timeZone: string;
  stylists: Stylist[];
  shopHours: ShopHoursDay[];
  appointments: CalendarAppointment[];
  onSelectAppointment: (a: CalendarAppointment) => void;
  onSelectDay?: (ymd: string) => void;
}) {
  const {
    view,
    dateYmd,
    timeZone,
    stylists,
    shopHours,
    appointments,
    onSelectAppointment,
    onSelectDay,
  } = props;

  function CalendarShell({ children }: { children: React.ReactNode }) {
    return (
      <div className="overflow-hidden rounded-2xl border border-zinc-200 bg-white dark:border-zinc-800 dark:bg-zinc-900">
        <div className="overflow-x-auto overflow-y-hidden">{children}</div>
      </div>
    );
  }

  if (view === "day") {
    const dayHours = hoursForYmd(dateYmd, shopHours, timeZone);
    const dayAppointments = appointments.filter(
      (a) => ymdFromIso(a.startAt, timeZone) === dateYmd,
    );
    const { start, end } = gridBounds([dateYmd], shopHours, dayAppointments, timeZone);
    const byStylist = new Map<string, CalendarAppointment[]>();
    for (const s of stylists) byStylist.set(s.id, []);
    for (const a of dayAppointments) {
      const list = byStylist.get(a.stylist.id);
      if (list) list.push(a);
      else byStylist.set(a.stylist.id, [a]);
    }

    const columns =
      stylists.length > 0
        ? stylists.map((s) => ({
            key: s.id,
            label: s.name,
            subtitle: dayHours?.enabled
              ? `${minutesToTime(dayHours.startMinutes)}–${minutesToTime(dayHours.endMinutes)}`
              : undefined,
            closed: !dayHours?.enabled,
          }))
        : [{ key: "_none", label: "No staff", closed: true }];

    return (
      <CalendarShell>
        <TimeGrid
          columns={columns}
          appointmentsByColumn={byStylist}
          gridStart={start}
          gridEnd={end}
          stylists={stylists}
          timeZone={timeZone}
          colorBy="stylist"
          onSelect={onSelectAppointment}
        />
      </CalendarShell>
    );
  }

  const days = weekYmds(dateYmd, timeZone);
  const weekAppointments = appointments.filter((a) => {
    const ymd = ymdFromIso(a.startAt, timeZone);
    return ymd >= days[0] && ymd <= days[6];
  });
  const { start, end } = gridBounds(days, shopHours, weekAppointments, timeZone);
  const byDay = new Map<string, CalendarAppointment[]>();
  for (const d of days) byDay.set(d, []);
  for (const a of weekAppointments) {
    const ymd = ymdFromIso(a.startAt, timeZone);
    const list = byDay.get(ymd);
    if (list) list.push(a);
  }

  const columns = days.map((ymd) => {
    const hours = hoursForYmd(ymd, shopHours, timeZone);
    return {
      key: ymd,
      label: dayColumnLabel(ymd),
      subtitle: hours?.enabled
        ? `${(byDay.get(ymd) ?? []).length} appt${(byDay.get(ymd) ?? []).length === 1 ? "" : "s"}`
        : undefined,
      closed: !hours?.enabled,
    };
  });

  return (
    <CalendarShell>
      <TimeGrid
        columns={columns}
        appointmentsByColumn={byDay}
        gridStart={start}
        gridEnd={end}
        stylists={stylists}
        timeZone={timeZone}
        colorBy="stylist"
        showStylistOnBlock
        onSelect={onSelectAppointment}
        onColumnHeaderClick={onSelectDay}
        activeColumnKey={dateYmd}
      />
    </CalendarShell>
  );
}

export function scheduleNavHref(basePath: string, dateYmd: string, view: ScheduleViewMode) {
  const params = new URLSearchParams({ date: dateYmd, view });
  return `${basePath}?${params.toString()}`;
}

export function shiftScheduleDate(dateYmd: string, view: ScheduleViewMode, delta: number) {
  if (view === "week") {
    return addDaysYmd(dateYmd, delta * 7);
  }
  return addDaysYmd(dateYmd, delta);
}

export function weekRangeLabel(dateYmd: string) {
  const start = startOfWeekYmd(dateYmd);
  const end = addDaysYmd(start, 6);
  const [sy, sm, sd] = start.split("-").map(Number);
  const [ey, em, ed] = end.split("-").map(Number);
  const startLabel = new Date(sy, sm - 1, sd).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
  const endLabel = new Date(ey, em - 1, ed).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
  return `${startLabel} – ${endLabel}`;
}
