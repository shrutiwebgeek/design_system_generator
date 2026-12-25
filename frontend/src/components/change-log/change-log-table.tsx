import { useState } from "react";
import type { ChangeEntry } from "@/lib/change-log";
import { changeTime, fullTime } from "@/lib/change-time";
import { cn } from "@/lib/utils";
import * as styles from "@/styles/change-log.styles";

const COLUMNS = ["Time", "What", "Before", "After"] as const;

/** The token edits and resets made to this component, as a table, newest first. */
export function ChangeLogTable({ log }: { log: ChangeEntry[] }) {
  // "Today" is measured from when the panel opened, or the newest row if that's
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
    <div className={styles.tableWrap}>
      <table className={styles.table}>
        <caption className="sr-only">
          History of this component's edits, newest first
        </caption>
        <thead>
          <tr>
            {COLUMNS.map((name) => (
              <th key={name} scope="col" className={styles.headCell}>
                {name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {log.map(({ id, at, what, before, after }) => (
            <tr key={id}>
              <td className={cn(styles.cell, styles.nowrap)}>
                <time
                  dateTime={new Date(at).toISOString()}
                  title={fullTime(at)}
                >
                  {changeTime(at, now)}
                </time>
              </td>
              <td className={styles.cell}>{what}</td>
              <td className={cn(styles.cell, styles.valueText)}>{before}</td>
              <td className={cn(styles.cell, styles.valueText)}>{after}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
