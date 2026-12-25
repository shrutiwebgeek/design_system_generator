import { cn } from "@/lib/utils";
import { fill, row } from "./atoms";

// Atoms for the VS Code surfaces only; their colors are the --editor tokens in index.css.
/** VS Code's focus blue, drawn inside the edge so panels don't clip it. */
const focusInside =
  "focus-visible:outline-1 focus-visible:-outline-offset-1 focus-visible:outline-editor-focus";
const hoverLight = "hover:bg-white/10 hover:text-editor-tab-foreground";
const panelColumn = "flex min-h-0 flex-col";
/**
 * VS Code's scrollbar: a translucent grey slider (#79797966, its default, from
 * training) on a transparent track, instead of the browser's white one. It
 * inherits, so every scroller inside picks it up.
 */
const editorScrollbars = "[scrollbar-color:#79797966_transparent]";

/**
 * A code block that fills its panel. Default size, not "sm": sm's padding sits
 * behind a group-data variant that className can't override. text-xs gives
 * VS Code's 12px instead.
 */
const codeSurface = cn(
  fill,
  "rounded-none border-0 bg-editor text-xs",
  editorScrollbars,
);

/** Square buttons on the dark surfaces; looks held down while aria-pressed. */
export const iconButton = cn(
  hoverLight,
  focusInside,
  "inline-flex size-7 items-center justify-center rounded outline-none",
  "text-editor-foreground",
  "aria-pressed:bg-white/10 aria-pressed:text-editor-tab-foreground",
  "[&_svg]:size-4",
);

// File editor
export const editor = cn(panelColumn, "size-full");
export const editorSurface = cn(codeSurface, "text-editor-foreground");
export const editorHeader =
  "gap-0 bg-editor-tabs p-0 pe-2 text-editor-foreground";
export const fileTabs = cn("flex min-w-0 overflow-x-auto", editorScrollbars);
export const fileTab = cn(
  row,
  focusInside,
  "h-9 shrink-0 border-e border-editor-border px-3 outline-none",
  "text-[13px] text-editor-tab-inactive-foreground",
  "hover:text-editor-foreground",
  "data-active:bg-editor data-active:text-editor-tab-foreground",
  "[&_svg]:size-4",
);
export const editorActions = "gap-0.5";
export const copyButton = cn(hoverLight, "text-editor-foreground");
export const filePanel = cn(panelColumn, "flex-1 outline-none");
export const fileCode = cn(focusInside, "flex-1");
export const codeLine = "before:text-editor-line-number";

/** The blue of VS Code's default (Seti) icon theme. */
export const fileIcon = "text-[#519aba]";

// Workbench
export const workbenchPanel = panelColumn;
export const divider =
  "bg-editor-border hover:bg-editor-focus focus-visible:ring-editor-focus";

// Bottom panel (TERMINAL, HISTORY) and the terminal in it
export const terminal = cn(panelColumn, "flex-1 bg-editor");
/** 32px: also the height of the Preview's History bar when it's closed. */
export const terminalHeader =
  "flex h-8 shrink-0 items-center justify-between ps-4 pe-2";
export const panelTabs = "flex items-center gap-4";
/**
 * VS Code's panel titles: small caps, the open one white and underlined, the
 * others the inactive-tab grey (#969696, 5.6:1 on the editor).
 */
export const panelTab = cn(
  focusInside,
  "inline-flex items-center border-b border-transparent pb-0.5 outline-none",
  "text-[11px] tracking-wide text-editor-tab-inactive-foreground uppercase",
  "hover:text-editor-foreground",
  "data-active:border-editor-tab-foreground data-active:text-editor-tab-foreground",
);
export const panelContent = cn(panelColumn, "flex-1 outline-none");
/** VS Code's badge beside a panel title ("HISTORY 3"): white on a translucent grey pill. */
export const panelCount = cn(
  "ms-1.5 rounded-full bg-white/15 px-1.5 text-[10px] leading-4 tabular-nums",
  "tracking-normal text-editor-tab-foreground",
);
export const terminalActions = "flex items-center gap-1";
/** Run tests: a small text button beside close; dimmed while a run is going. */
export const runButton = cn(
  hoverLight,
  focusInside,
  "inline-flex h-6 items-center gap-1 rounded px-2 text-xs outline-none",
  "text-editor-foreground disabled:opacity-60",
  "[&_svg]:size-3.5",
);
export const terminalSurface = cn(codeSurface, "text-terminal-foreground");
export const terminalCode = cn(focusInside, "flex-1 pt-1");
