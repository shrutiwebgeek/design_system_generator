import type { ChangeHistory } from "@/lib/change-log";
import * as styles from "@/styles/change-log.styles";
import { ChangeLogList } from "./change-log-list";
import { ClearHistoryButton } from "./clear-history-button";

/** The History tab beside Control Panel: how many changes, Clear history, the list. */
export function HistoryPanel({ log, onClear }: ChangeHistory) {
  return (
    <>
      {log.length > 0 && (
        <div className={styles.top}>
          <p className={styles.summary}>
            {log.length} {log.length === 1 ? "change" : "changes"}
          </p>
          <ClearHistoryButton onClear={onClear} />
        </div>
      )}
      <ChangeLogList log={log} />
    </>
  );
}

/** The tab's count pill ("History 3"); nothing at 0. Screen readers hear "3 changes". */
export function HistoryCount({ count }: { count: number }) {
  if (count === 0) return null;
  return (
    <span className={styles.count}>
      {count}
      <span className="sr-only">{count === 1 ? " change" : " changes"}</span>
    </span>
  );
}
