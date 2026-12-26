/**
 * Which lines of `after` are new or changed, and where lines of `before` were
 * removed, by a longest-common-subsequence diff. A plain position-by-position
 * compare would mark everything below the first added or removed line as changed.
 */
export interface LineChanges {
  /** Indexes into `after`'s lines. */
  changed: number[];
  /** A removal sits after this line of `after`; -1 means before the first line. */
  removedAfter: number[];
}

/** lcs[i][j]: the longest common run of a[i..] and b[j..]. */
function lcsTable(a: string[], b: string[]): Uint16Array[] {
  const table = Array.from(
    { length: a.length + 1 },
    () => new Uint16Array(b.length + 1),
  );
  for (let i = a.length - 1; i >= 0; i--)
    for (let j = b.length - 1; j >= 0; j--)
      table[i]![j] =
        a[i] === b[j]
          ? table[i + 1]![j + 1]! + 1
          : Math.max(table[i + 1]![j]!, table[i]![j + 1]!);
  return table;
}

/**
 * Within a run of removed and added lines (a hunk), the added lines count as
 * changed. Only removals beyond them get a "removed" mark, at the hunk's end, so a
 * rewritten line shows as changed, not as removed and added.
 */
export function lineChanges(before: string, after: string): LineChanges {
  const a = before.split("\n");
  const b = after.split("\n");
  const lcs = lcsTable(a, b);
  const changed: number[] = [];
  const removedAfter: number[] = [];
  let removed = 0;
  let added = 0;
  const closeHunk = (j: number) => {
    if (removed > added) removedAfter.push(j - 1);
    removed = 0;
    added = 0;
  };

  let i = 0;
  let j = 0;
  while (i < a.length || j < b.length) {
    if (i < a.length && j < b.length && a[i] === b[j]) {
      closeHunk(j);
      i++;
      j++;
    } else if (
      j < b.length &&
      (i >= a.length || lcs[i]![j + 1]! >= lcs[i + 1]![j]!)
    ) {
      changed.push(j);
      added++;
      j++;
    } else {
      removed++;
      i++;
    }
  }
  closeHunk(j);
  return { changed, removedAfter };
}
