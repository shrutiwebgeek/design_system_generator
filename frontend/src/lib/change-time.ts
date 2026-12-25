/** Midnight at the start of this time's day, in local time. */
const dayStart = (time: number) => new Date(time).setHours(0, 0, 0, 0);

/** The day before, at midnight. setDate, not minus 24h, so DST days work. */
const dayBefore = (time: number) => {
  const date = new Date(dayStart(time));
  date.setDate(date.getDate() - 1);
  return date.getTime();
};

/**
 * When a change happened, short enough for a table cell: "Today 14:32",
 * "Yesterday 09:05", "24 Dec 18:05", or "24 Dec 2025 18:05" for an older year.
 * Words in English like the rest of the app; date and clock in the user's locale.
 */
export function changeTime(at: number, now: number, locale?: string): string {
  const clock = new Intl.DateTimeFormat(locale, {
    hour: "2-digit",
    minute: "2-digit",
  }).format(at);
  const day = dayStart(at);
  if (day === dayStart(now)) return `Today ${clock}`;
  if (day === dayBefore(now)) return `Yesterday ${clock}`;

  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
  const date = new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    ...(sameYear ? {} : { year: "numeric" }),
  }).format(at);
  return `${date} ${clock}`;
}

/** The full moment, for the cell's tooltip: "Friday 25 December 2026 at 14:32:05". */
export const fullTime = (at: number, locale?: string): string =>
  new Intl.DateTimeFormat(locale, {
    dateStyle: "full",
    timeStyle: "medium",
  }).format(at);
