import { useEffect, useState } from "react";
import { firstSeen, nextSeen, settled, type LineMarks } from "@/lib/line-marks";

/** Updates closer together than this are one change: a Size edit redraws twice. */
const BURST_MS = 500;

/**
 * The lines a Controls edit changed in an open file, kept until the next change.
 * State follows the code during render (React's "adjust state when a prop
 * changes"); a timer ends the change once updates stop arriving.
 */
export function useLineChanges(identity: string, code: string): LineMarks {
  const [seen, setSeen] = useState(() => firstSeen(identity, code));
  const next = nextSeen(seen, identity, code);
  if (next !== seen) setSeen(next);

  useEffect(() => {
    if (seen.base === null) return;
    const timer = setTimeout(() => setSeen(settled), BURST_MS);
    return () => clearTimeout(timer);
  }, [seen.code, seen.base]);

  return next.marks;
}
