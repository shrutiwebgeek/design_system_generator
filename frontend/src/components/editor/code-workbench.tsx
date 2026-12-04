import type { RewriteWarning } from "@dsg/design-data/types";
import { useRef, useState } from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";
import {
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
} from "@/components/ui/resizable";
import { PlayIcon } from "lucide-react";
import type { TestRun } from "@/hooks/use-test-run";
import { TerminalCodicon } from "@/icons/terminal-codicon";
import type { EditorFile } from "@/lib/editor-files";
import { terminalLog } from "@/lib/terminal-log";
import { testLog } from "@/lib/test-log";
import * as styles from "@/styles/editor.styles";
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
}

/**
 * The editor over a resizable terminal, like VS Code's panel. Drag the divider (or
 * focus it and use the arrow keys) to resize; drag it to the bottom or press × to
 * close; the terminal button in the editor header toggles it. The terminal follows
 * the open file: the rewrite warnings for the component, the test run for its test.
 */
export function CodeWorkbench({
  files,
  openFile,
  onOpenFileChange,
  source,
  warnings,
  testRun,
}: CodeWorkbenchProps) {
  const terminalRef = useRef<PanelImperativeHandle>(null);
  const [terminalOpen, setTerminalOpen] = useState(true);

  const closeTerminal = () => terminalRef.current?.collapse();
  // FileEditor opens the first file when openFile isn't one of them; follow it.
  const active = files.find((f) => f.name === openFile) ?? files[0];
  const testFile = `${source}.test.tsx`;
  const testing = active?.name === testFile;
  const toggleTerminal = () => {
    if (terminalOpen) closeTerminal();
    else terminalRef.current?.expand();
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
              aria-label="Terminal"
              aria-pressed={terminalOpen}
              title={terminalOpen ? "Hide terminal" : "Show terminal"}
              onClick={toggleTerminal}
              className={styles.iconButton}
            >
              <TerminalCodicon />
            </button>
          }
        />
      </ResizablePanel>
      <ResizableHandle className={styles.divider} />
      <ResizablePanel
        panelRef={terminalRef}
        defaultSize="30"
        minSize={96}
        collapsible
        collapsedSize={0}
        onResize={({ inPixels }) => setTerminalOpen(inPixels > 0)}
        className={styles.workbenchPanel}
      >
        {testing ? (
          <Terminal
            label="Terminal: test results"
            log={testLog(testFile, `${source}.tsx`, testRun)}
            actions={
              <button
                type="button"
                onClick={testRun.run}
                disabled={testRun.running}
                className={styles.runButton}
              >
                <PlayIcon aria-hidden="true" />
                {testRun.running ? "Running…" : "Run Tests"}
              </button>
            }
            onClose={closeTerminal}
          />
        ) : (
          <Terminal
            label="Terminal: rewrite warnings"
            log={terminalLog(source, warnings)}
            onClose={closeTerminal}
          />
        )}
      </ResizablePanel>
    </ResizablePanelGroup>
  );
}
