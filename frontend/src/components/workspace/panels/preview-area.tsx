import type { RefObject } from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";
import { ChangesPanel } from "@/components/change-log/changes-panel";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import type { ChangeHistory } from "@/lib/change-log";
import * as styles from "@/styles/workspace.styles";
import { PreviewPanel } from "./preview-panel";

interface PreviewAreaProps {
  source: string;
  label: string;
  frameRef: RefObject<HTMLIFrameElement | null>;
  /** The Changes panel; Workspace opens it from the header's Changes button. */
  changesRef: RefObject<PanelImperativeHandle | null>;
  onChangesOpenChange: (open: boolean) => void;
  changes: ChangeHistory;
}

/**
 * The preview over the change history. The history starts closed (her call,
 * 2026-12-25); drag the divider or use the header's Changes button.
 */
export function PreviewArea({
  changesRef,
  onChangesOpenChange,
  changes,
  ...preview
}: PreviewAreaProps) {
  return (
    <ResizablePanelGroup orientation="vertical">
      <ResizablePanel minSize="20" className={styles.previewPane}>
        <PreviewPanel {...preview} />
      </ResizablePanel>
      <ResizableHandle />
      <ResizablePanel
        panelRef={changesRef}
        defaultSize={0}
        minSize={96}
        collapsible
        collapsedSize={0}
        onResize={({ inPixels }) => onChangesOpenChange(inPixels > 0)}
        className={styles.previewPane}
      >
        <ChangesPanel
          {...changes}
          onClose={() => changesRef.current?.collapse()}
        />
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
