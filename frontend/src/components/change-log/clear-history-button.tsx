import { runButton } from "@/styles/editor.styles";

interface ClearHistoryButtonProps {
  /** Nothing to clear: the button is dimmed. */
  disabled: boolean;
  onClear: () => void;
}

/** Empties the history, not the edits. A text button, like Run Tests on the terminal. */
export function ClearHistoryButton({
  disabled,
  onClear,
}: ClearHistoryButtonProps) {
  return (
    <button
      type="button"
      title="Removes these rows. Your edits stay as they are."
      disabled={disabled}
      onClick={onClear}
      className={runButton}
    >
      Clear history
    </button>
  );
}
