import { describe, expect, it } from "vitest";
import { firstSeen, nextSeen, settled } from "./line-marks";

const file = (...lines: string[]) => lines.join("\n");
const view = "button.tsx|Default:drawn";

describe("nextSeen", () => {
  it("marks nothing on first sight", () => {
    const seen = firstSeen(view, file("a", "h-md"));
    expect([...seen.marks.changed]).toEqual([]);
    expect(seen.marks.version).toBe(0);
  });

  it("returns the same state when the code didn't change", () => {
    const seen = firstSeen(view, file("a"));
    expect(nextSeen(seen, view, file("a"))).toBe(seen);
  });

  it("marks the lines an edit changed and counts it as one change", () => {
    const seen = nextSeen(
      firstSeen(view, file("a", "h-md", "x")),
      view,
      file("a", "h-lg", "x"),
    );
    expect([...seen.marks.changed]).toEqual([1]);
    expect(seen.marks.version).toBe(1);
  });

  it("merges the quick updates of one edit, compared with the code before it", () => {
    // A Size edit: the classes change, then the redrawn JSX arrives.
    let seen = firstSeen(view, file("h-md", '<Button size="md">'));
    seen = nextSeen(seen, view, file("h-lg", '<Button size="md">'));
    seen = nextSeen(seen, view, file("h-lg", '<Button size="lg">'));
    expect([...seen.marks.changed]).toEqual([0, 1]);
    expect(seen.marks.version).toBe(1);
  });

  it("starts a new change once the last one has settled", () => {
    let seen = nextSeen(
      firstSeen(view, file("h-md", "x")),
      view,
      file("h-lg", "x"),
    );
    seen = nextSeen(settled(seen), view, file("h-lg", "y"));
    expect([...seen.marks.changed]).toEqual([1]);
    expect(seen.marks.version).toBe(2);
  });

  it("starts over unmarked for another story or its first draw", () => {
    const seen = nextSeen(firstSeen(view, file("h-md")), view, file("h-lg"));
    const other = nextSeen(seen, "button.tsx|Outline:waiting", file("other"));
    expect([...other.marks.changed]).toEqual([]);
    expect(other.marks.version).toBe(0);
  });
});
