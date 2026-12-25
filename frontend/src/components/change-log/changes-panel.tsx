import { XIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { ChangeHistory } from "@/lib/change-log";
import * as styles from "@/styles/change-log.styles";
import { ChangeLogTable } from "./change-log-table";
import { ClearHistoryButton } from "./clear-history-button";

interface ChangesPanelProps extends ChangeHistory {
  onClose: () => void;
}

/** The Preview tab's bottom panel: the change history, in the app's own colors. */
export function ChangesPanel({ log, onClear, onClose }: ChangesPanelProps) {
  return (
    <section aria-label="Changes" className={styles.panel}>
      <div className={styles.panelHeader}>
        <h2 className={styles.panelTitle}>Changes</h2>
        <div className={styles.panelActions}>
          <ClearHistoryButton
            tone="app"
            disabled={log.length === 0}
            onClear={onClear}
          />
          <Button
            variant="ghost"
            size="icon-sm"
            aria-label="Close changes"
            title="Close changes"
            onClick={onClose}
          >
            <XIcon aria-hidden="true" />
          </Button>
        </div>
      </div>
      <ChangeLogTable log={log} tone="app" />
    </section>
  );
}
