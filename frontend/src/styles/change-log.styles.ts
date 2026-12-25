import { cn } from "@/lib/utils";
import { column, fill, heading, note } from "./atoms";

/**
 * The Changes table has two looks: "editor" on the Code tab's dark panel (the
 * --editor tokens), "app" under the preview, on the cream like Controls.
 */
export type ChangeLogTone = "editor" | "app";

const scroller = cn(fill, "overflow-auto");
export const tableWrap: Record<ChangeLogTone, string> = {
  // VS Code's grey scrollbar slider on a transparent track, as in editor.styles.
  editor: cn(scroller, "[scrollbar-color:#79797966_transparent]"),
  app: scroller,
};
export const table = "w-full border-collapse text-left text-xs";

const headBase = "sticky top-0 px-4 py-1.5 whitespace-nowrap";
/** Column names: the inactive-tab grey on the editor (5.6:1), muted on the card (6.11:1). */
export const headCell: Record<ChangeLogTone, string> = {
  editor: cn(
    headBase,
    "bg-editor font-normal text-editor-tab-inactive-foreground",
  ),
  app: cn(headBase, "bg-card font-medium text-muted-foreground"),
};

const cellBase = "px-4 py-1.5 align-top";
export const cell: Record<ChangeLogTone, string> = {
  editor: cn(
    cellBase,
    "border-t border-editor-border text-terminal-foreground",
  ),
  app: cn(cellBase, "border-t text-foreground"),
};
/** Time, Before and After stay on one line; What wraps if the panel is narrow. */
export const nowrap = "whitespace-nowrap tabular-nums";
export const valueText = "font-mono whitespace-nowrap";

export const empty: Record<ChangeLogTone, string> = {
  editor: "p-4 text-xs text-editor-foreground",
  app: cn(note, "p-4 text-xs"),
};

// The Preview tab's panel: a title bar over the table, on the card.
export const panel = cn(column, "size-full border-t bg-card");
export const panelHeader =
  "flex h-10 shrink-0 items-center justify-between ps-4 pe-1.5";
export const panelTitle = cn(heading, "text-sm");
export const panelActions = "flex items-center gap-1";
