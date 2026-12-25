import { useRef, useState } from "react";
import type { PanelImperativeHandle } from "react-resizable-panels";

/** The History bar's height when closed: the terminal's 32px title bar. */
export const HISTORY_BAR_PX = 32;

/**
 * The Preview tab's History accordion: closed to its title bar at first, opened by
 * the arrow at the bar's right end or by dragging the divider up.
 */
export function useChangesPanel() {
  const ref = useRef<PanelImperativeHandle>(null);
  const [open, setOpen] = useState(false);

  const toggle = () => {
    const panel = ref.current;
    if (!panel) return;
    // 30%, like the terminal. expand() restores the last size, which is the bar at first.
    if (panel.isCollapsed()) panel.resize("30%");
    else panel.collapse();
  };
  // Open once it's taller than its bar; a pixel of slack for rounding.
  const onResize = ({ inPixels }: { inPixels: number }) =>
    setOpen(inPixels > HISTORY_BAR_PX + 1);

  return { ref, open, toggle, onResize };
}
