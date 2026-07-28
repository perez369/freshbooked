"use client";

import { btn, btnSm, labelUpper } from "@/lib/ui-classes";
import {
  RECURRENCE_OCCURRENCE_COUNTS,
  type RecurrenceMode,
  type RecurrenceOccurrenceCount,
  type WeeklyRecurrenceRangeMode,
} from "@/lib/appointment-recurrence";

export function BookingStepIndicator<T extends string>(props: {
  steps: { id: T; label: string }[];
  current: T;
}) {
  const { steps, current } = props;
  const currentIndex = steps.findIndex((s) => s.id === current);

  return (
    <ol className="flex items-center gap-2">
      {steps.map((step, index) => {
        const done = index < currentIndex;
        const active = step.id === current;
        return (
          <li key={step.id} className="flex min-w-0 flex-1 items-center gap-2">
            <div className="flex min-w-0 items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                  active
                    ? "bg-zinc-900 text-white dark:bg-zinc-100 dark:text-zinc-900"
                    : done
                      ? "bg-zinc-200 text-zinc-700 dark:bg-zinc-700 dark:text-zinc-100"
                      : "bg-zinc-100 text-zinc-500 dark:bg-zinc-800 dark:text-zinc-400"
                }`}
              >
                {index + 1}
              </span>
              <span
                className={`truncate text-xs font-medium sm:text-sm ${
                  active
                    ? "text-zinc-900 dark:text-zinc-50"
                    : "text-zinc-500 dark:text-zinc-400"
                }`}
              >
                {step.label}
              </span>
            </div>
            {index < steps.length - 1 ? (
              <span className="hidden h-px min-w-4 flex-1 bg-zinc-200 sm:block dark:bg-zinc-700" />
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}

export function SelectionCard(props: {
  title: string;
  subtitle?: string;
  selected: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  const { title, subtitle, selected, disabled = false, onClick } = props;
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={`w-full rounded-xl border px-4 py-3 text-left transition ${
        selected
          ? "border-zinc-900 bg-zinc-50 ring-1 ring-zinc-900 dark:border-zinc-100 dark:bg-zinc-800 dark:ring-zinc-100"
          : "border-zinc-200 bg-white hover:border-zinc-300 dark:border-zinc-800 dark:bg-zinc-900 dark:hover:border-zinc-700"
      } ${disabled ? "cursor-default opacity-70" : ""}`}
    >
      <p className="font-medium text-zinc-900 dark:text-zinc-50">{title}</p>
      {subtitle ? (
        <p className="mt-0.5 text-sm text-zinc-600 dark:text-zinc-400">{subtitle}</p>
      ) : null}
    </button>
  );
}

export function BookingRepeatStep(props: {
  recurrenceMode: RecurrenceMode;
  rangeMode: WeeklyRecurrenceRangeMode;
  occurrenceCount: RecurrenceOccurrenceCount;
  recurrenceEndDate: string;
  disabled?: boolean;
  onRecurrenceModeChange: (mode: RecurrenceMode) => void;
  onRangeModeChange: (mode: WeeklyRecurrenceRangeMode) => void;
  onOccurrenceCountChange: (count: RecurrenceOccurrenceCount) => void;
  onRecurrenceEndDateChange: (value: string) => void;
  onBack: () => void;
  onNext: () => void;
  nextLabel?: string;
  canProceed?: boolean;
}) {
  const {
    recurrenceMode,
    rangeMode,
    occurrenceCount,
    recurrenceEndDate,
    disabled = false,
    onRecurrenceModeChange,
    onRangeModeChange,
    onOccurrenceCountChange,
    onRecurrenceEndDateChange,
    onBack,
    onNext,
    nextLabel = "Next",
    canProceed = true,
  } = props;

  return (
    <div className="space-y-3">
      <p className={labelUpper}>Repeat</p>
      <ul className="grid gap-2 sm:grid-cols-2">
        <li>
          <SelectionCard
            title="One time"
            subtitle="Single appointment"
            selected={recurrenceMode === "none"}
            disabled={disabled}
            onClick={() => onRecurrenceModeChange("none")}
          />
        </li>
        <li>
          <SelectionCard
            title="Weekly"
            subtitle="Same day and time each week"
            selected={recurrenceMode === "weekly"}
            disabled={disabled}
            onClick={() => onRecurrenceModeChange("weekly")}
          />
        </li>
      </ul>

      {recurrenceMode === "weekly" ? (
        <div className="space-y-2">
          <p className={labelUpper}>How should it end?</p>
          <ul className="grid gap-2 sm:grid-cols-2">
            <li>
              <SelectionCard
                title="How many weeks"
                subtitle="Pick 4, 8, or 12 weeks"
                selected={rangeMode === "count"}
                disabled={disabled}
                onClick={() => onRangeModeChange("count")}
              />
            </li>
            <li>
              <SelectionCard
                title="Set end date"
                subtitle="Repeat weekly until a date"
                selected={rangeMode === "end_date"}
                disabled={disabled}
                onClick={() => onRangeModeChange("end_date")}
              />
            </li>
          </ul>
          {rangeMode === "count" ? (
            <ul className="grid grid-cols-3 gap-2">
              {RECURRENCE_OCCURRENCE_COUNTS.map((count) => (
                <li key={count}>
                  <SelectionCard
                    title={`${count} weeks`}
                    selected={occurrenceCount === count}
                    disabled={disabled}
                    onClick={() => onOccurrenceCountChange(count)}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <label>
              <span className={labelUpper}>End date</span>
              <input
                type="date"
                value={recurrenceEndDate}
                onChange={(e) => onRecurrenceEndDateChange(e.target.value)}
                className="mt-1 w-full rounded-lg border border-zinc-300 px-3 py-2 text-sm dark:border-zinc-700 dark:bg-zinc-900"
              />
            </label>
          )}
        </div>
      ) : null}

      <div className="flex justify-between gap-2 pt-2">
        <button type="button" disabled={disabled} onClick={onBack} className={btnSm}>
          Back
        </button>
        <button type="button" disabled={disabled || !canProceed} onClick={onNext} className={btnSm}>
          {nextLabel}
        </button>
      </div>
    </div>
  );
}

export function formatPrice(cents: number) {
  return (cents / 100).toLocaleString(undefined, {
    style: "currency",
    currency: "USD",
  });
}
