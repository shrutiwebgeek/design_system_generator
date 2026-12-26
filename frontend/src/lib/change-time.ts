import type { ChangeEntry } from "./change-log";

/** Midnight at the start of this time's day, in local time. */
const dayStart = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** The day before, at midnight. setDate, not minus 24h, so DST days work. */
const dayBefore = (time: number) => {
  const date = new Date(dayStart(time));
  date.setDate(date.getDate() - 1);
  return date.getTime();
};

/**
 * The day a change happened, as a History heading: "Today", "Yesterday",
 * "24 Dec", or "24 Dec 2025" for an older year. Words in English like the rest
 * of the app; the date in the user's locale.
 */
export function dayLabel(at: number, now: number, locale?: string): string {
  const day = dayStart(at);
  if (day === dayStart(now)) return "Today";
  if (day === dayBefore(now)) return "Yesterday";

  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(at);
}

/** The time of day beside each row, in the locale's clock: "14:32" or "2:32 PM". */
export const clockTime = (at: number, locale?: string): string =>
  new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(at);

/** The full moment, for the row's tooltip: "Friday 25 December 2026 at 14:32:05". */
export const fullTime = (at: number, locale?: string): string =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeStyle: "medium",
  }).format(at);

export interface DayGroup {
  label: string;
  rows: ChangeEntry[];
}

/** Rows (newest first) under their day's heading, in the same order. */
export function byDay(
  log: ChangeEntry[],
  now: number,
  locale?: string,
): DayGroup[] {
  const groups: DayGroup[] = [];
  for (const row of log) {
    const label = dayLabel(row.at, now, locale);
    const last = groups.at(-1);
    if (last?.label === label) last.rows.push(row);
    else groups.push({ label, rows: [row] });
  }
  return groups;
}
