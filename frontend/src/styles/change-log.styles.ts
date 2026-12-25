import { cn } from "@/lib/utils";
import { column, fill } from "./atoms";

// The History table and the Preview tab's History bar, dark like the terminal
// (the --editor tokens) on both tabs.

export const tableWrap = cn(
  fill,
  "overflow-auto",
  // VS Code's grey scrollbar slider on a transparent track, as in editor.styles.
  "[scrollbar-color:#79797966_transparent]",
);
export const table = "w-full border-collapse text-left text-xs";
/** Column names: the inactive-tab grey (5.6:1 on the editor). */
export const headCell = cn(
  "sticky top-0 px-4 py-1.5 whitespace-nowrap",
  "bg-editor font-normal text-editor-tab-inactive-foreground",
);
export const cell = cn(
  "px-4 py-1.5 align-top",
  "border-t border-editor-border text-terminal-foreground",
);
/** Time, Before and After stay on one line; What wraps if the panel is narrow. */
export const nowrap = "whitespace-nowrap tabular-nums";
export const valueText = "font-mono whitespace-nowrap";
export const empty = "p-4 text-xs text-editor-foreground";

// Preview's History bar: the terminal's 32px title bar, always showing, over the table.
export const accordion = cn(column, "size-full bg-editor");
/** The title as VS Code shows an open panel's: white small caps. */
export const accordionTitle = cn(
  "inline-flex items-center",
  "text-[11px] font-normal tracking-wide text-editor-tab-foreground uppercase",
);
export const accordionBody = cn(column, fill);
