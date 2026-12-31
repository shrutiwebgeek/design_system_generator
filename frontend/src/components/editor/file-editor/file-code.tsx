import { useEffect, useMemo, useRef } from "react";
import { CodeBlockContent, CodeBlockLine } from "@/components/ui/code-block";
import { useHighlightedCode } from "@/hooks/use-highlighted-code";
import { useLineChanges } from "@/hooks/use-line-changes";
import type { EditorFile } from "@/lib/editor-files";
import { lineChanges } from "@/lib/line-diff";
import { cn } from "@/lib/utils";
import * as styles from "@/styles/editor.styles";

const NOTHING = new Set<number>();

/**
 * One file's code, with line numbers. Lines that differ from the story's defaults
 * keep a blue gutter bar and a "+" (and a red notch where lines were removed) until
 * the Controls are set back; the lines the latest edit changed also flash green, and
 * the first of them scrolls into view. The pre is focusable for keyboard scrolling.
 * shadcn draws its focus ring from a direct child of the block, which the tab panel
 * around this breaks, so it has its own.
 */
export function FileCode({ file }: { file: EditorFile }) {
  const lines = useHighlightedCode(file.code, "tsx");
  const latest = useLineChanges(`${file.name}|${file.view ?? ""}`, file.code);
  const edited = useMemo(() => {
    if (file.baseline === undefined) return null;
    const diff = lineChanges(file.baseline, file.code);
    return {
      changed: new Set(diff.changed),
      removedAfter: new Set(diff.removedAfter),
    };
  }, [file.baseline, file.code]);
  const differs = edited?.changed ?? NOTHING;
  const removed = edited?.removedAfter ?? NOTHING;

  const firstLatest = Math.min(...latest.changed);
  const firstRef = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    if (latest.version > 0)
      firstRef.current?.scrollIntoView({ block: "nearest" });
  }, [latest.version]);

  return (
    <CodeBlockContent lineNumbers className={styles.fileCode}>
      {lines.map((line, i) => {
        const flashing = latest.changed.has(i);
        return (
          <CodeBlockLine
            // A line the latest edit changed remounts per edit, so its flash restarts.
            key={flashing ? `${i}:${latest.version}` : i}
            ref={i === firstLatest ? firstRef : undefined}
            className={cn(
              styles.codeLine,
              differs.has(i) && styles.lineEdited,
              flashing && styles.lineFlash,
              removed.has(i) && styles.lineRemovedBelow,
              i === 0 && removed.has(-1) && styles.lineRemovedAbove,
            )}
          >
            {line}
          </CodeBlockLine>
        );
      })}
    </CodeBlockContent>
  );
}
