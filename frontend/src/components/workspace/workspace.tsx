import type { StoryArgs } from "@dsg/design-data/types";
import { useState } from "react";
import { useGeneratedComponent } from "@/api";
import { Tabs, TabsContent } from "@/components/ui/tabs";
import { useChangesPanel } from "@/hooks/use-changes-panel";
import { usePreviewFrame } from "@/hooks/use-preview-frame";
import { useTestRun } from "@/hooks/use-test-run";
import { useTokenEdits } from "@/hooks/use-token-edits";
import type { ReadyComponent } from "@/lib/component-catalog";
import { shownStory, storySelection } from "@/lib/preview-story";
import { isWorkspaceTab, type WorkspaceTab } from "@/lib/workspace-tab";
import * as styles from "@/styles/workspace.styles";
import { ControlsPanel } from "./controls/controls-panel";
import { PanelHeader } from "./panels/panel-header";
import { CodePanel } from "./panels/editor-panel";
import { PreviewArea } from "./panels/preview-area";

interface WorkspaceProps {
  component: ReadyComponent;
  /** The story picked in the sidebar. */
  story: string;
  tab: WorkspaceTab;
  onTabChange: (tab: WorkspaceTab) => void;
  /** null until the user switches modes in the preview. */
  mode: string | null;
  onModeChange: (mode: string) => void;
  fullScreen: boolean;
  onFullScreenChange: (fullScreen: boolean) => void;
}

/** The playground (middle) and the controls (right) for one component. Keyed by source, so state resets per component. */
export function Workspace({
  component: { source, label },
  story,
  tab,
  onTabChange,
  mode,
  onModeChange,
  fullScreen,
  onFullScreenChange,
}: WorkspaceProps) {
  const generated = useGeneratedComponent(source);
  // The Controls panel's args, shared by every story: Text set once shows on all of them.
  const [editedArgs, setEditedArgs] = useState<StoryArgs | null>(null);
  const tokens = useTokenEdits(source);
  const { frameRef, info, snippet } = usePreviewFrame({
    story,
    args: editedArgs,
    tokenEdits: tokens.edits,
    mode,
    onModeChange,
  });
  // Lives here, not in the Code panel, which unmounts when another tab opens.
  const [openFile, setOpenFile] = useState(`${source}.tsx`);
  // Here too, so the last test run's results survive switching tabs.
  const testRun = useTestRun(source);
  const changesPanel = useChangesPanel();
  const changes = { log: tokens.log, onClear: tokens.clearLog };
  const args = editedArgs ?? info?.args;

  return (
    <>
      <main className={styles.main}>
        <Tabs
          value={tab}
          onValueChange={(value: unknown) => {
            if (isWorkspaceTab(value)) onTabChange(value);
          }}
          className={styles.tabs}
        >
          <PanelHeader
            fullScreen={fullScreen}
            onFullScreenChange={onFullScreenChange}
            changes={
              tab === "preview"
                ? { open: changesPanel.open, onToggle: changesPanel.toggle }
                : undefined
            }
          />
          {/* keepMounted: switching to Code and back shouldn't reload the frame. */}
          <TabsContent value="preview" keepMounted className={styles.panel}>
            <PreviewArea
              source={source}
              label={label}
              frameRef={frameRef}
              changesRef={changesPanel.ref}
              onChangesOpenChange={changesPanel.onOpenChange}
              changes={changes}
            />
          </TabsContent>
          <TabsContent value="code" className={styles.panel}>
            <CodePanel
              generated={generated}
              selection={
                info && args ? storySelection(info, story, args) : null
              }
              snippet={snippet}
              testRun={testRun}
              openFile={openFile}
              onOpenFileChange={setOpenFile}
              changes={changes}
            />
          </TabsContent>
        </Tabs>
      </main>
      {!fullScreen && (
        <ControlsPanel
          info={info}
          story={info ? shownStory(info, story) : undefined}
          args={args}
          onArgsChange={setEditedArgs}
          mode={mode ?? info?.mode}
          tokens={tokens}
        />
      )}
    </>
  );
}
