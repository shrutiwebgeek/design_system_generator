import type { RewriteWarning } from "@dsg/design-data/types";
import { useRef, useState } from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { PlayIcon } from "lucide-react";
import { ChangeLogTable } from "@/components/change-log/change-log-table";
import { ClearHistoryButton } from "@/components/change-log/clear-history-button";
import type { TestRun } from "@/hooks/use-test-run";
import { TerminalCodicon } from "@/icons/terminal-codicon";
import type { ChangeHistory } from "@/lib/change-log";
import type { EditorFile } from "@/lib/editor-files";
import { terminalLog } from "@/lib/terminal-log";
import { testLog } from "@/lib/test-log";
import * as styles from "@/styles/editor.styles";
import { BottomPanel, type PanelTab } from "./bottom-panel/bottom-panel";
import { FileEditor } from "./file-editor/file-editor";
import { Terminal } from "./terminal/terminal";

interface CodeWorkbenchProps {
  files: EditorFile[];
  openFile: string;
  onOpenFileChange: (name: string) => void;
  source: string;
  warnings: RewriteWarning[];
  /** The Run tests button's state; its results show while the test file is open. */
  testRun: TestRun;
  /** The token edit history, for the History tab. */
  changes: ChangeHistory;
}

/**
 * The editor over a resizable bottom panel, like VS Code's. Drag the divider (or
 * focus it and use the arrow keys) to resize; drag it to the bottom or press × to
 * close; the terminal button in the editor header toggles it. Its Terminal tab
 * follows the open file: the rewrite warnings for the component, the test run for
 * its test. Its History tab lists the token edits.
 */
export function CodeWorkbench({
  files,
  openFile,
  onOpenFileChange,
  source,
  warnings,
  testRun,
  changes,
}: CodeWorkbenchProps) {
  const panelRef = useRef<PanelImperativeHandle>(null);
  const [panelOpen, setPanelOpen] = useState(true);
  const [panelTab, setPanelTab] = useState("terminal");

  const closePanel = () => panelRef.current?.collapse();
  // FileEditor opens the first file when openFile isn't one of them; follow it.
  const active = files.find((f) => f.name === openFile) ?? files[0];
  const testFile = `${source}.test.tsx`;
  const testing = active?.name === testFile;
  const togglePanel = () => {
    if (panelOpen) closePanel();
    else panelRef.current?.expand();
  };

  const terminalTab: PanelTab = {
    value: "terminal",
    label: "Terminal",
    actions: testing && (
      <button
        type="button"
        onClick={testRun.run}
        disabled={testRun.running}
        className={styles.runButton}
      >
        <PlayIcon aria-hidden="true" />
        {testRun.running ? "Running…" : "Run Tests"}
      </button>
    ),
    content: testing ? (
      <Terminal
        label="Terminal: test results"
        log={testLog(testFile, `${source}.tsx`, testRun)}
      />
    ) : (
      <Terminal
        label="Terminal: rewrite warnings"
        log={terminalLog(source, warnings)}
      />
    ),
  };
  const historyTab: PanelTab = {
    value: "history",
    label: "History",
    count: changes.log.length,
    actions: (
      <ClearHistoryButton
        tone="editor"
        disabled={changes.log.length === 0}
        onClear={changes.onClear}
      />
    ),
    content: <ChangeLogTable log={changes.log} tone="editor" />,
  };

  return (
    <ResizablePanelGroup orientation="vertical">
      <ResizablePanel minSize="20" className={styles.workbenchPanel}>
        <FileEditor
          files={files}
          openFile={openFile}
          onOpenFileChange={onOpenFileChange}
          actions={
            <button
              type="button"
              aria-label="Terminal and history"
              aria-pressed={panelOpen}
              title={
                panelOpen
                  ? "Hide terminal and history"
                  : "Show terminal and history"
              }
              onClick={togglePanel}
              className={styles.iconButton}
            >
              <TerminalCodicon />
            </button>
          }
        />
      </ResizablePanel>
      <ResizableHandle className={styles.divider} />
      <ResizablePanel
        panelRef={panelRef}
        defaultSize="30"
        minSize={96}
        collapsible
        collapsedSize={0}
        onResize={({ inPixels }) => setPanelOpen(inPixels > 0)}
        className={styles.workbenchPanel}
      >
        <BottomPanel
          tabs={[terminalTab, historyTab]}
          tab={panelTab}
          onTabChange={setPanelTab}
          onClose={closePanel}
        />
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
