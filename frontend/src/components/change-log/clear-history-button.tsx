import { Button } from "@/components/ui/button";
import type { ChangeLogTone } from "@/styles/change-log.styles";
import { runButton } from "@/styles/editor.styles";

interface ClearHistoryButtonProps {
  tone: ChangeLogTone;
  /** Nothing to clear: the button is dimmed. */
  disabled: boolean;
  onClear: () => void;
}

const HINT = "Removes these rows. Your edits stay as they are.";

/** Empties the change history. A text button, like Run Tests beside it on the dark panel. */
export function ClearHistoryButton({
  tone,
  disabled,
  onClear,
}: ClearHistoryButtonProps) {
  if (tone === "editor")
    return (
      <button
        type="button"
        title={HINT}
        disabled={disabled}
        onClick={onClear}
        className={runButton}
      >
        Clear history
      </button>
    );

  return (
    <Button
      variant="ghost"
      size="sm"
      title={HINT}
      disabled={disabled}
      onClick={onClear}
    >
      Clear history
    </Button>
  );
}
