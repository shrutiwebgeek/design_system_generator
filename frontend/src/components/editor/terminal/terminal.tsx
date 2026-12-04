import { XIcon } from "lucide-react";
import type { ReactNode } from "react";
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockLine,
} from "@/components/ui/code-block";
import { useHighlightedCode } from "@/hooks/use-highlighted-code";
import { stripAnsi } from "@/lib/ansi";
import * as styles from "@/styles/editor.styles";

interface TerminalProps {
  /** What it shows, for screen readers: "Terminal: rewrite warnings". */
  label: string;
  /** The output as ANSI text. */
  log: string;
  /** Buttons next to close, e.g. Run tests. */
  actions?: ReactNode;
  onClose: () => void;
}

/** VS Code's terminal panel: the rewrite warnings, or the test results. */
export function Terminal({ label, log, actions, onClose }: TerminalProps) {
  const lines = useHighlightedCode(log, "ansi");
  return (
    <section aria-label={label} className={styles.terminal}>
      <div className={styles.terminalHeader}>
        <span className={styles.terminalTitle}>Terminal</span>
        <div className={styles.terminalActions}>
          {actions}
          <button
            type="button"
            aria-label="Close terminal"
            title="Close terminal"
            onClick={onClose}
            className={styles.iconButton}
          >
            <XIcon />
          </button>
        </div>
      </div>
      <CodeBlock className={styles.terminalSurface}>
        <CodeBlockContent className={styles.terminalCode}>
          {lines.map((line, i) => (
            // Before the highlighter loads, lines are raw strings: hide the escape codes.
            <CodeBlockLine key={i}>
              {typeof line === "string" ? stripAnsi(line) : line}
            </CodeBlockLine>
          ))}
        </CodeBlockContent>
      </CodeBlock>
    </section>
  );
}
