import { cn } from "@/lib/utils";
import { mutedText, note } from "./atoms";

// History, a tab beside Control Panel in the right column, in the cream of
// Controls: the same on Preview and Code, in light and dark preview.

export const top = "flex items-center justify-between gap-2 pb-1";
export const summary = cn(note, "text-xs");
/** Sage pill, the secondary color: its text is 7.05:1 (index.css). */
export const count =
  "rounded-full bg-secondary px-1.5 text-xs leading-5 tabular-nums text-secondary-foreground";
/** Day headings: muted on the cream, 5.71:1. */
export const day = cn(
  mutedText,
  "pt-2 pb-1 text-xs font-semibold tracking-wide uppercase",
);
export const row = "grid gap-0.5 border-t border-border/60 py-1.5";
export const rowTop = "flex items-baseline justify-between gap-2";
/** Truncates in the narrow column; the full text is in its title. */
export const what = "truncate text-sm font-medium";
export const time = cn(mutedText, "shrink-0 font-mono text-xs tabular-nums");
export const change = "flex flex-wrap items-center gap-1.5 font-mono text-xs";
/** A color's swatch, like ColorField's: a small square with a faint edge. */
export const swatch =
  "inline-block size-3 shrink-0 rounded-sm border border-foreground/20";
export const arrow = mutedText;
export const empty = cn(note, "text-xs");
