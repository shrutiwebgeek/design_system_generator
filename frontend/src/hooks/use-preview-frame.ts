import {
  isModeMessage,
  isReadyMessage,
  isSnippetMessage,
} from "@dsg/design-data/preview-messages";
import type {
  PreviewReadyMessage,
  PreviewSelectMessage,
  PreviewSnippetMessage,
  StoryArgs,
} from "@dsg/design-data/types";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import { shownStory } from "@/lib/preview-story";
import { tokenValues, type TokenEdits } from "@/lib/token-edits";

interface PreviewFrameOptions {
  story: string;
  /** The Controls panel's args; null for the stories file's own. */
  args: StoryArgs | null;
  /** The designer's token edits, applied over the generated theme. */
  tokenEdits: TokenEdits;
  /** null until the user switches modes in the frame: the frame's own mode applies. */
  mode: string | null;
  /** The frame's own mode button switched modes. */
  onModeChange: (mode: string) => void;
}

/**
 * The tool's side of the preview protocol (types in @dsg/design-data/types): keeps
 * the frame on the tool's story, args, token edits and mode. Returns the ref for the iframe and
 * what the frame reported: its stories and controls, and the open story's JSX. Both
 * are null until the frame has loaded.
 */
export function usePreviewFrame({
  story,
  args,
  tokenEdits,
  mode,
  onModeChange,
}: PreviewFrameOptions) {
  const frameRef = useRef<HTMLIFrameElement>(null);
  // null until the frame reports in. Replaced on every frame reload (a new srcDoc),
  // which is the cue to send the current selection again.
  const [info, setInfo] = useState<PreviewReadyMessage | null>(null);
  // The open story's JSX, for the Code tab's file; null until the frame draws.
  const [snippet, setSnippet] = useState<PreviewSnippetMessage | null>(null);

  // Reads the latest onModeChange without re-subscribing when it changes.
  const onMessage = useEffectEvent((event: MessageEvent<unknown>) => {
    // The frame's origin is opaque ("null"), so trust the sender window instead.
    if (event.source !== frameRef.current?.contentWindow) return;
    if (isReadyMessage(event.data)) setInfo(event.data);
    else if (isSnippetMessage(event.data)) setSnippet(event.data);
    else if (isModeMessage(event.data)) onModeChange(event.data.mode);
  });

  useEffect(() => {
    const listener = (event: MessageEvent<unknown>) => onMessage(event);
    window.addEventListener("message", listener);
    return () => window.removeEventListener("message", listener);
  }, []);

  useEffect(() => {
    const shown = info && shownStory(info, story);
    if (!info || !shown) return;
    // Anything the frame doesn't know falls back to what it opened with.
    const message: PreviewSelectMessage = {
      type: "dsg-preview:select",
      story: shown.name,
      args: args ?? info.args,
      tokenValues: tokenValues(info.tokens, tokenEdits),
      mode: mode !== null && info.modes.includes(mode) ? mode : info.mode,
    };
    frameRef.current?.contentWindow?.postMessage(message, "*");
  }, [info, story, args, tokenEdits, mode]);

  return { frameRef, info, snippet };
}
