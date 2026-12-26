import { useState } from "react";
import type { ChangeEntry } from "@/lib/change-log";
import { byDay, clockTime, fullTime } from "@/lib/change-time";
import * as styles from "@/styles/change-log.styles";

const HEX = /^#[0-9a-f]{6}([0-9a-f]{2})?$/i;

/** A value as shown in a row: a color gets its swatch, anything else is text. */
function Value({ text }: { text: string }) {
  return (
    <span className="inline-flex items-center gap-1">
      {HEX.test(text) && (
        <span
          aria-hidden="true"
          className={styles.swatch}
          style={{ backgroundColor: text }}
        />
      )}
      {text}
    </span>
  );
}

/**
 * The token edits and resets made to this component, newest first, under day
 * headings ("Today", "Yesterday", "24 Dec"). Each row: what changed and when,
 * then before → after.
 */
export function ChangeLogList({ log }: { log: ChangeEntry[] }) {
  // "Today" is measured from when the list opened, or the newest row if that's
  // later, so a change made after midnight never shows as a future date.
  const [openedAt] = useState(Date.now);
  const now = Math.max(openedAt, log[0]?.at ?? 0);

  if (log.length === 0)
    return (
      <p className={styles.empty}>
        No changes yet. Edit a color or border in the Control Panel and it shows
        up here.
      </p>
    );

  return (
    <div>
      {byDay(log, now).map(({ label, rows }) => (
        <section key={label} aria-label={label}>
          <h2 className={styles.day}>{label}</h2>
          <ul>
            {rows.map(({ id, at, what, before, after }) => (
              <li key={id} className={styles.row}>
                <div className={styles.rowTop}>
                  <span title={what} className={styles.what}>
                    {what}
                  </span>
                  <time
                    dateTime={new Date(at).toISOString()}
                    title={fullTime(at)}
                    className={styles.time}
                  >
                    {clockTime(at)}
                  </time>
                </div>
                <p className={styles.change}>
                  <Value text={before} />
                  <span className={styles.arrow}>
                    <span aria-hidden="true">→</span>
                    <span className="sr-only">to</span>
                  </span>
                  <Value text={after} />
                </p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
