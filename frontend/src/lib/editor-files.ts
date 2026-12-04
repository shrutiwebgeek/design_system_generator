import { storyFile } from "@dsg/design-data/story-file";
import type {
  GenerateResponse,
  PreviewSnippetMessage,
} from "@dsg/design-data/types";
import type { StorySelection } from "./preview-story";

export interface EditorFile {
  name: string;
  code: string;
}

const testFileOf = (source: string): string => `${source}.test.tsx`;

/**
 * Code tab: the component for the open story, ready to paste (story-file.ts in
 * design-data), then the predefined test. The whole component shows until the
 * preview has said which story is open. The shared files (theme.css, lib/utils.ts,
 * dependencies.json) only come with the download.
 */
export function codeFiles(
  { source, files, storyCode }: GenerateResponse,
  selection: StorySelection | null,
  snippet: PreviewSnippetMessage | null,
): EditorFile[] {
  const own = `${source}.tsx`;
  const narrowed =
    storyCode && selection
      ? storyFile({ code: storyCode, name: own, snippet, ...selection })
      : null;
  // The component first, then the test, as files a project would have.
  const order = (name: string) => (name === own ? 0 : 1);
  return Object.entries(files)
    .sort(([a], [b]) => order(a) - order(b))
    .map(([name, code]) => ({
      name,
      code: name === own ? (narrowed ?? code) : code,
    }));
}

/** Tests tab: the predefined test, when the template has one. */
export function testFiles({ source, files }: GenerateResponse): EditorFile[] {
  const name = testFileOf(source);
  const code = files[name];
  return code === undefined ? [] : [{ name, code }];
}
