import type {
  PreviewReadyMessage,
  StoryArgs,
  StoryInfo,
} from "@dsg/design-data/types";

/** The story the frame shows for `name`: that one, or its first if it doesn't know the name. */
export const shownStory = (
  info: PreviewReadyMessage,
  name: string,
): StoryInfo | undefined =>
  info.stories.find((s) => s.name === name) ?? info.stories[0];

/** The open story's variant and size: which parts of the component the Code tab shows. */
export interface StorySelection {
  story: string;
  variant: string;
  size: string;
}

/**
 * The variant the open story fixes, and the size its controls set (Size, or Icon size
 * on the Icon story: both set the size prop). null when either is missing.
 */
export function storySelection(
  info: PreviewReadyMessage,
  name: string,
  args: StoryArgs,
): StorySelection | null {
  const story = shownStory(info, name);
  const sizeArg = story?.controls.find((key) => {
    const control = info.controls[key];
    return control?.type === "select" && (control.prop ?? key) === "size";
  });
  const size = sizeArg === undefined ? undefined : args[sizeArg];
  if (!story?.variant || typeof size !== "string") return null;
  return { story: story.name, variant: story.variant, size };
}
