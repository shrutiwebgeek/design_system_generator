import { useState, type ReactNode } from "react";
import {
  HistoryCount,
  HistoryPanel,
} from "@/components/change-log/history-panel";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { ChangeHistory } from "@/lib/change-log";
import * as styles from "@/styles/workspace.styles";

type ColumnTab = "controls" | "history";
const isColumnTab = (value: unknown): value is ColumnTab =>
  value === "controls" || value === "history";

interface ControlsColumnProps {
  /** Under the tab bar, above the Control Panel's sections. */
  note?: string;
  history: ChangeHistory;
  /** The Control Panel tab's sections. */
  children: ReactNode;
}

/**
 * The right column: Control Panel and History as tabs, in a 48px bar level with
 * Preview / Code. Control Panel opens first; History is the same on both of the
 * middle panel's tabs.
 */
export function ControlsColumn({
  note,
  history,
  children,
}: ControlsColumnProps) {
  const [tab, setTab] = useState<ColumnTab>("controls");
  return (
    <aside aria-label="Controls" className={styles.controls}>
      <Tabs
        value={tab}
        onValueChange={(value: unknown) => {
          if (isColumnTab(value)) setTab(value);
        }}
        className={styles.tabs}
      >
        <div className={styles.panelHeader}>
          <TabsList variant="line" className={styles.tabList}>
            <TabsTrigger value="controls" className={styles.tab}>
              Control Panel
            </TabsTrigger>
            <TabsTrigger value="history" className={styles.tab}>
              History
              <HistoryCount count={history.log.length} />
            </TabsTrigger>
          </TabsList>
        </div>
        <TabsContent value="controls" className={styles.controlsScroll}>
          {note && <p className={styles.panelNote}>{note}</p>}
          {children}
        </TabsContent>
        <TabsContent value="history" className={styles.historyScroll}>
          <HistoryPanel {...history} />
        </TabsContent>
      </Tabs>
    </aside>
  );
}
