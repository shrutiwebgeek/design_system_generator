import { useRef, useState } from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";

/**
 * The Preview tab's Changes panel: closed at first, opened from the header's
 * Changes button or by dragging its divider up.
 */
export function useChangesPanel() {
  const ref = useRef<PanelImperativeHandle>(null);
  const [open, setOpen] = useState(false);

  const toggle = () => {
    const panel = ref.current;
    if (!panel) return;
    // 30%, like the terminal. expand() restores the last size, which is 0 at first.
    if (panel.isCollapsed()) panel.resize("30%");
    else panel.collapse();
  };

  return { ref, open, onOpenChange: setOpen, toggle };
}
