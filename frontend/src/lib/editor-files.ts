import { storyFile } from "@dsg/design-data/story-file";
import type {
  GenerateResponse,
  PreviewSnippetMessage,
} from "@dsg/design-data/types";
import type { StorySelection } from "./preview-story";

export interface EditorFile {
  name: string;
  code: string;
  /**
   * What the code shows: the open story, and whether the preview has drawn it yet.
   * The latest-edit flash only compares versions with the same view, so a story
   * switch or the first draw isn't shown as a change; a Controls edit is.
   */
  view?: string;
  /**
   * The same file at the story's default args: lines that differ from it are marked
   * until the Controls are set back. Absent until the preview has drawn the story.
   */
  baseline?: string;
}

interface Selections {
  /** The open story's variant and size, from the Controls. */
  current: StorySelection | null;
  /** The same story at its default args. */
  defaults: StorySelection | null;
}

/**
 * Code tab: the component for the open story, ready to paste (story-file.ts in
 * design-data), then the predefined test. The whole component shows until the
 * preview has said which story is open. The shared files (theme.css, lib/utils.ts,
 * dependencies.json) only come with the download.
 */
export function codeFiles(
  { source, files, storyCode }: GenerateResponse,
  { current, defaults }: Selections,
  snippet: PreviewSnippetMessage | null,
): EditorFile[] {
  const own = `${source}.tsx`;
  const narrowed =
    storyCode && current
      ? storyFile({ code: storyCode, name: own, snippet, ...current })
      : null;
  const drawn = snippet !== null && snippet.story === current?.story;
  const view =
    narrowed && current
      ? `${current.story}:${drawn ? "drawn" : "waiting"}`
      : undefined;
  const baseline =
    storyCode && defaults && drawn
      ? (storyFile({
          code: storyCode,
          name: own,
          snippet: { ...snippet, ...snippet.defaults },
          ...defaults,
        }) ?? undefined)
      : undefined;
  // The component first, then the test, as files a project would have.
  const order = (name: string) => (name === own ? 0 : 1);
  return Object.entries(files)
    .sort(([a], [b]) => order(a) - order(b))
    .map(([name, code]) =>
      name === own
        ? { name, code: narrowed ?? code, view, baseline }
        : { name, code },
    );
}
