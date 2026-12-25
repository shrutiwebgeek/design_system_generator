import { cn } from "@/lib/utils";
import {
  center,
  column,
  fill,
  focusRing,
  heading,
  mutedText,
  note,
  row,
} from "./atoms";

export const main = cn(column, "min-w-0 flex-1");
export const tabs = cn(fill, "gap-0");

// Header: flat tabs on a bar, like Storybook's addon panel
/** 48px (her call): the tabs fill it; the icon buttons are 36px, 6px from each edge. */
export const panelHeader =
  "flex h-12 shrink-0 items-stretch justify-between border-b bg-card ps-1 pe-1.5";
export const tabList =
  "h-full gap-0 rounded-none p-0 group-data-horizontal/tabs:h-full";
/**
 * shadcn's inactive text-foreground/60 fails AA; muted-foreground is 6.11 on the card.
 * The underline sits on the header's bottom edge (shadcn puts it 5px below the tab).
 */
export const tab = cn(
  "h-full flex-none cursor-pointer rounded-none px-2.5 text-muted-foreground",
  "group-data-horizontal/tabs:after:bottom-0",
);
export const panelActions = "flex items-center gap-1";
/**
 * Icon buttons that are disabled but stay focusable (Download, the resets), so their
 * tooltip still explains them. Base UI sets aria-disabled then, so the dimming hangs on it.
 */
export const disabledIconButton = cn(
  "aria-disabled:cursor-not-allowed aria-disabled:opacity-50",
  "aria-disabled:hover:bg-transparent",
);
/**
 * Card glass, solid: the card color with the bronze border, small text (15.4:1). Solid,
 * because the tooltips open over text, which showed through at 88% and 90%. The arrow
 * is outlined on its two outer edges.
 */
export const tipContent = cn(
  "px-2 py-1 text-xs",
  "border border-primary bg-card text-foreground shadow-sm",
  "*:last:border-t *:last:border-l *:last:border-primary *:last:bg-card *:last:fill-card",
);

// Panels
export const panel = "min-h-0";
export const previewFrame = "block size-full";
/** Each half of the Preview tab: the frame above, the change history below. */
export const previewPane = cn(column, "min-h-0");
/** Status text inside takes the editor's colors: the app's muted brown is ~2.5:1 here. */
export const editorPanel = cn(
  column,
  "size-full bg-editor text-editor-foreground",
  "[&_[data-status]]:text-editor-foreground",
);
export const status = cn(center, note, "size-full p-4");

// Controls
export const controls = cn(
  column,
  "w-78 shrink-0 gap-6 overflow-y-auto border-l p-3",
);
export const controlsTitle = cn(heading);
export const controlSection = cn(column, "gap-4");
export const sectionTitle = cn(heading);
/** The title on the left, a reset on the right; the same height with or without it. */
export const sectionHeader = "flex min-h-8 items-center justify-between gap-2";
export const sectionNote = cn(note, "text-xs");
export const panelNote = cn(note, "text-xs");
/** The title and its note, kept close together. */
export const controlsHeader = cn(column, "gap-1");
export const controlField = cn(column, "gap-2");
export const checkboxField = "gap-2 font-normal";
export const selectTrigger = "w-full";
export const sliderHeader = "flex items-center justify-between gap-2";
export const sliderValue = cn(note, "text-xs tabular-nums");
/**
 * Deep sage on light bronze (her pick, 2026-11-27): the track is the brand bronze at 20%
 * on the cream, the fill deep sage (3.69:1 on the cream, 2.9:1 against the track), and
 * the thumb keeps shadcn's bronze outline (6.25:1). The marks (3.19:1) show the steps.
 */
export const slider = cn(
  "[&_[data-slot=slider-track]]:bg-ring/20",
  "[&_[data-slot=slider-range]]:bg-secondary-strong",
);
/** The row of step marks under a slider; each mark is placed under its step. */
export const sliderMarks = "relative -mt-1 h-1.5";
export const sliderMark = "absolute top-0 h-1.5 w-px -translate-x-1/2 bg-input";
export const colorRow = cn(row, "gap-2");
/** The opacity beside the hex: a number with a "%" after it, no spinner buttons. */
export const opacityField = "relative w-18 shrink-0";
export const opacityInput = cn(
  "pr-6 tabular-nums [appearance:textfield]",
  "[&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none",
);
export const opacitySuffix = cn(
  mutedText,
  "pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2 text-sm",
);
/** The hex field's error: the same tooltip in red, border and text (7.0:1). */
export const errorTip = cn(
  tipContent,
  "border-destructive text-destructive *:last:border-destructive",
);
/** The native color input, trimmed to a swatch beside the text field. */
export const swatch = cn(
  focusRing,
  "h-9 w-10 shrink-0 cursor-pointer rounded-md border bg-transparent p-1",
);
/** No single color to show: the swatch is hidden behind a diagonal line. */
export const swatchUnset = cn(
  swatch,
  "[&::-webkit-color-swatch]:opacity-0 [&::-moz-color-swatch]:opacity-0",
  "bg-[linear-gradient(to_top_right,transparent_47%,var(--color-muted-foreground)_47%,var(--color-muted-foreground)_53%,transparent_53%)]",
);
