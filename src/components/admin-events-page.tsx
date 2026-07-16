"use client";

import { useActionState, useState } from "react";
import {
  addCalendarEvent,
  deleteCalendarEvent,
  updateCalendarEvent,
  type CalendarEventFormState,
} from "@/app/actions/calendar-events";
import {
  badge,
  btn,
  btnSm,
  card,
  cardText,
  cardTitle,
  input,
  labelUpper,
  pageMain,
  pageSubtitle,
  pageTitle,
} from "@/lib/ui-classes";

type PlanOption = { id: string; name: string };

type EventRow = {
  id: string;
  title: string;
  description: string | null;
  location: string | null;
  startAt: string;
  endAt: string;
  requiredPlanId: string | null;
  requiredPlan: { name: string } | null;
};

function ymdFromIso(iso: string) {
  const d = new Date(iso);
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}

function timeFromIso(iso: string) {
  const d = new Date(iso);
  return `${String(d.getHours()).padStart(2, "0")}:${String(d.getMinutes()).padStart(2, "0")}`;
}

function formatWhen(startIso: string, endIso: string) {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const day = start.toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
  const t1 = start.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  const t2 = end.toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
  return `${day} · ${t1} – ${t2}`;
}

function EventEditor(props: {
  event: EventRow;
  plans: PlanOption[];
  onDone: () => void;
}) {
  const { event, plans, onDone } = props;
  const [updateState, updateAction, updatePending] = useActionState(
    async (prev: CalendarEventFormState, fd: FormData) => {
      const result = await updateCalendarEvent(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as CalendarEventFormState,
  );
  const [deleteState, deleteAction, deletePending] = useActionState(
    async (prev: CalendarEventFormState, fd: FormData) => {
      const result = await deleteCalendarEvent(prev, fd);
      if (result.ok) onDone();
      return result;
    },
    {} as CalendarEventFormState,
  );

  return (
    <div className="rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900">
      <form action={updateAction} className="space-y-3">
        <input type="hidden" name="id" value={event.id} />
        <label>
          <span className={labelUpper}>Title</span>
          <input name="title" required defaultValue={event.title} className={input} />
        </label>
        <label>
          <span className={labelUpper}>Description (optional)</span>
          <textarea
            name="description"
            rows={2}
            defaultValue={event.description ?? ""}
            className={input}
          />
        </label>
        <label>
          <span className={labelUpper}>Location (optional)</span>
          <input name="location" defaultValue={event.location ?? ""} className={input} />
        </label>
        <div className="grid gap-3 sm:grid-cols-3">
          <label>
            <span className={labelUpper}>Date</span>
            <input
              name="date"
              type="date"
              required
              defaultValue={ymdFromIso(event.startAt)}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>Start</span>
            <input
              name="startTime"
              type="time"
              required
              defaultValue={timeFromIso(event.startAt)}
              className={input}
            />
          </label>
          <label>
            <span className={labelUpper}>End</span>
            <input
              name="endTime"
              type="time"
              required
              defaultValue={timeFromIso(event.endAt)}
              className={input}
            />
          </label>
        </div>
        <label>
          <span className={labelUpper}>Audience</span>
          <select
            name="requiredPlanId"
            defaultValue={event.requiredPlanId ?? ""}
            className={input}
          >
            <option value="">All subscribers</option>
            {plans.map((plan) => (
              <option key={plan.id} value={plan.id}>
                {plan.name} only
              </option>
            ))}
          </select>
        </label>
        <div className="flex gap-2">
          <button type="submit" disabled={updatePending} className={btnSm}>
            {updatePending ? "Saving…" : "Save"}
          </button>
          <button type="button" onClick={onDone} className={btnSm}>
            Cancel
          </button>
        </div>
        {updateState.error ? (
          <p className="text-sm text-red-600 dark:text-red-400">{updateState.error}</p>
        ) : null}
      </form>
      <form action={deleteAction} className="mt-3 border-t border-zinc-100 pt-3 dark:border-zinc-800">
        <input type="hidden" name="id" value={event.id} />
        <button
          type="submit"
          disabled={deletePending}
          className="text-sm text-red-600 hover:underline dark:text-red-400"
        >
          Delete event
        </button>
        {deleteState.error ? (
          <span className="ml-2 text-sm text-red-600 dark:text-red-400">{deleteState.error}</span>
        ) : null}
      </form>
    </div>
  );
}

export function AdminEventsPage(props: { events: EventRow[]; plans: PlanOption[] }) {
  const { events, plans } = props;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [addState, addAction, addPending] = useActionState(
    addCalendarEvent,
    {} as CalendarEventFormState,
  );

  return (
    <main className={pageMain}>
      <div>
        <h1 className={pageTitle}>Calendar events</h1>
        <p className={pageSubtitle}>
          Publish events to your members&apos; calendar feeds. They appear in Apple, Google, and
          Outlook after subscribers add their personal feed link.
        </p>
      </div>

      <section className={card}>
        <h2 className={cardTitle}>Add event</h2>
        <p className={cardText}>
          Choose &quot;All subscribers&quot; or limit the event to one plan tier.
        </p>
        <form
          action={addAction}
          className="mt-3 space-y-3"
          key={addState.ok ? "added" : "form"}
        >
          <label>
            <span className={labelUpper}>Title</span>
            <input name="title" required className={input} placeholder="Live Q&A" />
          </label>
          <label>
            <span className={labelUpper}>Description (optional)</span>
            <textarea name="description" rows={2} className={input} />
          </label>
          <label>
            <span className={labelUpper}>Location (optional)</span>
            <input name="location" className={input} placeholder="Zoom / venue" />
          </label>
          <div className="grid gap-3 sm:grid-cols-3">
            <label>
              <span className={labelUpper}>Date</span>
              <input name="date" type="date" required className={input} />
            </label>
            <label>
              <span className={labelUpper}>Start</span>
              <input name="startTime" type="time" required defaultValue="18:00" className={input} />
            </label>
            <label>
              <span className={labelUpper}>End</span>
              <input name="endTime" type="time" required defaultValue="19:00" className={input} />
            </label>
          </div>
          <label>
            <span className={labelUpper}>Audience</span>
            <select name="requiredPlanId" defaultValue="" className={input}>
              <option value="">All subscribers</option>
              {plans.map((plan) => (
                <option key={plan.id} value={plan.id}>
                  {plan.name} only
                </option>
              ))}
            </select>
          </label>
          <button type="submit" disabled={addPending} className={btn}>
            {addPending ? "Adding…" : "Add event"}
          </button>
        </form>
        {addState.error ? (
          <p className="mt-3 text-sm text-red-600 dark:text-red-400">{addState.error}</p>
        ) : null}
        {addState.ok ? (
          <p className="mt-3 text-sm text-green-700 dark:text-green-400">
            Event added — it will sync to subscriber calendars.
          </p>
        ) : null}
      </section>

      <section>
        <h2 className="mb-3 text-sm font-medium uppercase tracking-wide text-zinc-500 dark:text-zinc-400">
          {events.length === 0
            ? "No events yet"
            : `${events.length} event${events.length === 1 ? "" : "s"}`}
        </h2>
        <div className="space-y-3">
          {events.map((event) =>
            editingId === event.id ? (
              <EventEditor
                key={event.id}
                event={event}
                plans={plans}
                onDone={() => setEditingId(null)}
              />
            ) : (
              <div
                key={event.id}
                className="flex items-start justify-between gap-3 rounded-xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-semibold text-zinc-900 dark:text-zinc-50">{event.title}</p>
                    <span className={badge}>
                      {event.requiredPlan?.name
                        ? `${event.requiredPlan.name} only`
                        : "All subscribers"}
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-zinc-600 dark:text-zinc-400">
                    {formatWhen(event.startAt, event.endAt)}
                  </p>
                  {event.location ? (
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">{event.location}</p>
                  ) : null}
                  {event.description ? (
                    <p className="mt-2 line-clamp-2 text-sm text-zinc-600 dark:text-zinc-400">
                      {event.description}
                    </p>
                  ) : null}
                </div>
                <button type="button" onClick={() => setEditingId(event.id)} className={btnSm}>
                  Edit
                </button>
              </div>
            ),
          )}
        </div>
      </section>
    </main>
  );
}
