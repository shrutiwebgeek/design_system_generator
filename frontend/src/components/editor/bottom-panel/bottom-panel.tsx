import { Tabs } from "@base-ui/react/tabs";
import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import * as styles from "@/styles/editor.styles";

export interface PanelTab {
  value: string;
  label: string;
  /** Buttons beside close while this tab is open, e.g. Run Tests. */
  actions?: ReactNode;
  content: ReactNode;
}

interface BottomPanelProps {
  tabs: PanelTab[];
  tab: string;
  onTabChange: (tab: string) => void;
  onClose: () => void;
}

/**
 * VS Code's bottom panel: tabs on the left (TERMINAL, CHANGES), the open tab's
 * buttons and close on the right. Base UI Tabs directly, like the file editor.
 */
export function BottomPanel({
  tabs,
  tab,
  onTabChange,
  onClose,
}: BottomPanelProps) {
  const active = tabs.find((t) => t.value === tab) ?? tabs[0];
  if (!active) return null;

  return (
    <Tabs.Root
      value={active.value}
      onValueChange={(value: string) => onTabChange(value)}
      className={styles.terminal}
    >
      <div className={styles.terminalHeader}>
        <Tabs.List aria-label="Panel" className={styles.panelTabs}>
          {tabs.map(({ value, label }) => (
            <Tabs.Tab key={value} value={value} className={styles.panelTab}>
              {label}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        <div className={styles.terminalActions}>
          {active.actions}
          <button
            type="button"
            aria-label="Close panel"
            title="Close panel"
            onClick={onClose}
            className={styles.iconButton}
          >
            <XIcon />
          </button>
        </div>
      </div>
      {tabs.map(({ value, content }) => (
        <Tabs.Panel key={value} value={value} className={styles.panelContent}>
          {content}
        </Tabs.Panel>
      ))}
    </Tabs.Root>
  );
}
