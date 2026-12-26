import type {
  GenerateResponse,
  PreviewSnippetMessage,
} from "@dsg/design-data/types";
import type { UseQueryResult } from "@tanstack/react-query";
import { lazy, Suspense, type ReactNode } from "react";
import { ErrorBoundary } from "@/components/error-boundary/error-boundary";
import { codeFiles } from "@/lib/editor-files";
import type { TestRun } from "@/hooks/use-test-run";
import type { StorySelection } from "@/lib/preview-story";
import { editorPanel } from "@/styles/workspace.styles";
import { PanelStatus } from "./panel-status";

// The editor pulls in Shiki; load it the first time Code opens.
const CodeWorkbench = lazy(() =>
  import("@/components/editor/code-workbench").then((m) => ({
    default: m.CodeWorkbench,
  })),
);

interface GeneratedProps {
  generated: UseQueryResult<GenerateResponse>;
}

interface CodePanelProps extends GeneratedProps {
  /** The open story's variant and size; null until the preview has loaded. */
  selection: StorySelection | null;
  /** The same story at its default args, to mark what the Controls changed. */
  defaultSelection: StorySelection | null;
  /** The open story's JSX from the preview; null until it has drawn. */
  snippet: PreviewSnippetMessage | null;
  testRun: TestRun;
  openFile: string;
  onOpenFileChange: (name: string) => void;
}

/** The component for the open story and its test, with the rewrite warnings in a terminal. */
export function CodePanel({
  generated,
  selection,
  defaultSelection,
  snippet,
  ...editor
}: CodePanelProps) {
  return (
    <EditorPanel generated={generated}>
      {(data) => (
        <CodeWorkbench
          {...editor}
          files={codeFiles(
            data,
            { current: selection, defaults: defaultSelection },
            snippet,
          )}
          source={data.source}
          warnings={data.warnings}
        />
      )}
    </EditorPanel>
  );
}

interface EditorPanelProps extends GeneratedProps {
  children: (data: GenerateResponse) => ReactNode;
}

/** The dark area behind the editor: waits for the generated files, then for the editor. */
function EditorPanel({ generated, children }: EditorPanelProps) {
  return (
    <div className={editorPanel}>{editorContent(generated, children)}</div>
  );
}

function editorContent(
  { data, error }: UseQueryResult<GenerateResponse>,
  render: (data: GenerateResponse) => ReactNode,
) {
  // Data first: a failed background refetch shouldn't replace working code.
  if (data) {
    return (
      <ErrorBoundary message="The editor couldn't be loaded.">
        <Suspense fallback={<PanelStatus>Loading editor…</PanelStatus>}>
          {render(data)}
        </Suspense>
      </ErrorBoundary>
    );
  }
  if (error) return <PanelStatus alert>{error.message}</PanelStatus>;
  return <PanelStatus>Generating…</PanelStatus>;
}
