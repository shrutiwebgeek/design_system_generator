import { lineChanges } from "./line-diff";

export interface LineMarks {
  changed: ReadonlySet<number>;
  removedAfter: ReadonlySet<number>;
  /** Goes up once per change, so the flash restarts on the lines it marks. */
  version: number;
}

export const NO_MARKS: LineMarks = {
  changed: new Set(),
  removedAfter: new Set(),
  version: 0,
};

/** What an open file has shown so far, and what its last change marked. */
export interface Seen {
  /** File name and view: a different one starts over with no marks. */
  identity: string;
  code: string;
  /** The code from before the current change, while its updates are still arriving. */
  base: string | null;
  marks: LineMarks;
}

export const firstSeen = (identity: string, code: string): Seen => ({
  identity,
  code,
  base: null,
  marks: NO_MARKS,
});

/**
 * The next state for new code. Same view, new code: mark what changed since the
 * change began (`base`), so the quick updates of one edit mark as one. A new view
 * (another story, or its first draw) starts over unmarked. Returns `seen` itself
 * when nothing changed.
 */
export function nextSeen(seen: Seen, identity: string, code: string): Seen {
  if (seen.identity !== identity) return firstSeen(identity, code);
  if (seen.code === code) return seen;
  const base = seen.base ?? seen.code;
  const diff = lineChanges(base, code);
  return {
    identity,
    code,
    base,
    marks: {
      changed: new Set(diff.changed),
      removedAfter: new Set(diff.removedAfter),
      version: seen.base === null ? seen.marks.version + 1 : seen.marks.version,
    },
  };
}

/** The change is over: the next new code starts a new change. */
export const settled = (seen: Seen): Seen => ({ ...seen, base: null });
