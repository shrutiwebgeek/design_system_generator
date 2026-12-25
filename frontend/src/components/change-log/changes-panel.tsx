import { ChevronDownIcon, ChevronUpIcon } from "lucide-react";
import { useId } from "react";
import { CountBadge } from "@/components/editor/bottom-panel/count-badge";
import type { ChangeHistory } from "@/lib/change-log";
import * as styles from "@/styles/change-log.styles";
import * as editor from "@/styles/editor.styles";
import { ChangeLogTable } from "./change-log-table";
import { ClearHistoryButton } from "./clear-history-button";

interface ChangesPanelProps extends ChangeHistory {
  open: boolean;
  onToggle: () => void;
}

/**
 * The Preview tab's History, as an accordion: the terminal's title bar is always
 * at the bottom, and the arrow at its right end opens the table above it.
 */
export function ChangesPanel({
  log,
  onClear,
  open,
  onToggle,
}: ChangesPanelProps) {
  const bodyId = useId();
  const Arrow = open ? ChevronDownIcon : ChevronUpIcon;
  const label = open ? "Hide history" : "Show history";

  return (
    <section aria-label="History" className={styles.accordion}>
      <div className={editor.terminalHeader}>
        <h2 className={styles.accordionTitle}>
          History
          <CountBadge count={log.length} />
        </h2>
        <div className={editor.terminalActions}>
          {/* Only while open: clearing rows you can't see would be blind. */}
          {open && (
            <ClearHistoryButton disabled={log.length === 0} onClear={onClear} />
          )}
          <button
            type="button"
            aria-expanded={open}
            aria-controls={bodyId}
            aria-label={label}
            title={label}
            onClick={onToggle}
            className={editor.iconButton}
          >
            <Arrow aria-hidden="true" />
          </button>
        </div>
      </div>
      <div id={bodyId} className={styles.accordionBody}>
        {open && <ChangeLogTable log={log} />}
      </div>
    </section>
  );
}
