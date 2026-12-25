import type { RefObject } from "react";
import { ChangesPanel } from "@/components/change-log/changes-panel";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { HISTORY_BAR_PX, useChangesPanel } from "@/hooks/use-changes-panel";
import type { ChangeHistory } from "@/lib/change-log";
import { divider } from "@/styles/editor.styles";
import * as styles from "@/styles/workspace.styles";
import { PreviewPanel } from "./preview-panel";

interface PreviewAreaProps {
  source: string;
  label: string;
  frameRef: RefObject<HTMLIFrameElement | null>;
  changes: ChangeHistory;
}

/**
 * The preview over the History accordion (her call, 2026-12-25): a dark bar at the
 * bottom, closed at first; its arrow opens it, and the divider resizes it.
 */
export function PreviewArea({ changes, ...preview }: PreviewAreaProps) {
  const history = useChangesPanel();
  return (
    <ResizablePanelGroup orientation="vertical">
      <ResizablePanel minSize="20" className={styles.previewPane}>
        <PreviewPanel {...preview} />
      </ResizablePanel>
      <ResizableHandle className={divider} />
      <ResizablePanel
        panelRef={history.ref}
        defaultSize={HISTORY_BAR_PX}
        minSize={96}
        collapsible
        collapsedSize={HISTORY_BAR_PX}
        onResize={history.onResize}
        className={styles.previewPane}
      >
        <ChangesPanel
          {...changes}
          open={history.open}
          onToggle={history.toggle}
        />
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
