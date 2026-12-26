import { Button } from "@/components/ui/button";

/**
 * Empties the history, not the edits; its tooltip says so. Shown only when
 * there's something to clear.
 */
export function ClearHistoryButton({ onClear }: { onClear: () => void }) {
  return (
    <Button
      variant="ghost"
      size="xs"
      title="Removes these rows. Your edits stay as they are."
      onClick={onClear}
    >
      Clear history
    </Button>
  );
}
