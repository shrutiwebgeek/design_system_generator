import {
  DownloadIcon,
  HistoryIcon,
  Maximize2Icon,
  Minimize2Icon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { TabsList, TabsTrigger } from "@/components/ui/tabs";
import * as styles from "@/styles/workspace.styles";
import { IconTip } from "../icon-tip";

interface PanelHeaderProps {
  fullScreen: boolean;
  onFullScreenChange: (fullScreen: boolean) => void;
  /** The Preview tab's Changes panel; absent on Code, where it's a bottom-panel tab. */
  changes?: { open: boolean; onToggle: () => void };
}

/** Preview / Code, flat and underlined. */
export function PanelHeader(props: PanelHeaderProps) {
  return (
    <div className={styles.panelHeader}>
      <TabsList variant="line" className={styles.tabList}>
        <TabsTrigger value="preview" className={styles.tab}>
          Preview
        </TabsTrigger>
        <TabsTrigger value="code" className={styles.tab}>
          Code
        </TabsTrigger>
      </TabsList>
      <PanelActions {...props} />
    </div>
  );
}

function PanelActions({
  fullScreen,
  onFullScreenChange,
  changes,
}: PanelHeaderProps) {
  const FullScreenIcon = fullScreen ? Minimize2Icon : Maximize2Icon;
  return (
    <div className={styles.panelActions}>
      {changes && (
        <IconTip label={changes.open ? "Hide changes" : "Show changes"}>
          <Button
            variant="ghost"
            size="icon"
            aria-label="Changes"
            aria-pressed={changes.open}
            onClick={changes.onToggle}
          >
            <HistoryIcon aria-hidden="true" />
          </Button>
        </IconTip>
      )}
      {/* Zip download is the next step after the UI.
          focusableWhenDisabled: keyboard and screen-reader users can still reach it and
          its tooltip (a natively disabled button gets no pointer or focus events). */}
      <IconTip label="Download: coming soon">
        <Button
          variant="ghost"
          size="icon"
          disabled
          focusableWhenDisabled
          aria-label="Download (coming soon)"
          className={styles.disabledIconButton}
        >
          <DownloadIcon aria-hidden="true" />
        </Button>
      </IconTip>
      <IconTip label={fullScreen ? "Exit full screen (Esc)" : "Full screen"}>
        <Button
          variant="ghost"
          size="icon"
          aria-label={fullScreen ? "Exit full screen" : "Full screen"}
          onClick={() => onFullScreenChange(!fullScreen)}
        >
          <FullScreenIcon aria-hidden="true" />
        </Button>
      </IconTip>
    </div>
  );
}
