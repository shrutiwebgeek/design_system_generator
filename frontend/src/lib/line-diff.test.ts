import { describe, expect, it } from "vitest";
import { lineChanges } from "./line-diff";

const file = (...lines: string[]) => lines.join("\n");

describe("lineChanges", () => {
  it("finds nothing when the code is the same", () => {
    expect(lineChanges(file("a", "b"), file("a", "b"))).toEqual({
      changed: [],
      removedAfter: [],
    });
  });

  it("marks a rewritten line as changed, not as removed and added", () => {
    expect(lineChanges(file("a", "h-md", "c"), file("a", "h-lg", "c"))).toEqual(
      {
        changed: [1],
        removedAfter: [],
      },
    );
  });

  it("marks added lines", () => {
    expect(lineChanges(file("a", "c"), file("a", "b", "c"))).toEqual({
      changed: [1],
      removedAfter: [],
    });
  });

  it("marks where lines were removed, after the line above them", () => {
    expect(lineChanges(file("a", "b", "c", "d"), file("a", "d"))).toEqual({
      changed: [],
      removedAfter: [0],
    });
  });

  it("marks a removal at the very top as before the first line", () => {
    expect(lineChanges(file("x", "a"), file("a"))).toEqual({
      changed: [],
      removedAfter: [-1],
    });
  });

  it("keeps the lines after a removal unmarked, unlike a position compare", () => {
    // The real Size default → lg change: two lines rewritten, a two-line group gone.
    const before = file(
      "// Size default: 36px high",
      "h-ds-control-md gap-ds-xs px-ds-sm",
      "// Inside a button group",
      "in-data-[slot=button-group]:rounded-md",
      "// With an icon at the start or end",
      "has-data-[icon=inline-end]:pr-ds-sm",
      "className,",
    );
    const after = file(
      "// Size lg: 40px high",
      "h-ds-control-lg gap-ds-xs px-ds-sm",
      "// With an icon at the start or end",
      "has-data-[icon=inline-end]:pr-ds-sm",
      "className,",
    );
    expect(lineChanges(before, after)).toEqual({
      changed: [0, 1],
      removedAfter: [1],
    });
  });
});
