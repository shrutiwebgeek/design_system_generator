import type { ComponentTokenInfo } from "@dsg/design-data/types";
import { describe, expect, it } from "vitest";
import {
  LOG_LIMIT,
  editWhat,
  isChangeLog,
  logEdit,
  logReset,
  type ChangeEntry,
} from "./change-log";

const background: ComponentTokenInfo = {
  key: "outline.background",
  cssVar: "--outline-background",
  label: "Background",
  kind: "color",
  variant: "outline",
  values: { light: "#FFFFFF", dark: "#1E293B" },
};

const radius: ComponentTokenInfo = {
  key: "radius",
  cssVar: "--radius",
  label: "Corner radius",
  kind: "radius",
  values: { "*": "8px" },
  options: [
    { name: "sm", value: "4px" },
    { name: "md", value: "8px" },
    { name: "lg", value: "12px" },
  ],
};

let ids = 0;
const stamp = (at: number) => ({ id: `row-${++ids}`, at });

/** Applies edits one after another, like a drag firing onChange. */
function drag(
  log: ChangeEntry[],
  token: ComponentTokenInfo,
  scope: string,
  values: string[],
  start: string,
): ChangeEntry[] {
  let before = start;
  return values.reduce((acc, after, i) => {
    const next = logEdit(acc, token, scope, { before, after }, stamp(1000 + i));
    before = after;
    return next;
  }, log);
}

describe("editWhat", () => {
  it("names the token, its variant and the mode", () => {
    expect(editWhat(background, "light")).toBe("Background · Outline · light");
  });

  it("leaves the mode out for a token shared by every mode", () => {
    expect(editWhat(radius, "*")).toBe("Corner radius");
  });
});

describe("logEdit", () => {
  it("adds a row with the values as text, a scale step by name and value", () => {
    const [row] = logEdit(
      [],
      radius,
      "*",
      { before: "8px", after: "12px" },
      stamp(5),
    );
    expect(row).toMatchObject({
      at: 5,
      what: "Corner radius",
      before: "md 8px",
      after: "lg 12px",
    });
  });

  it("merges back-to-back edits to one token into one row", () => {
    const log = drag(
      [],
      background,
      "light",
      ["#EEEEEE", "#DDDDDD", "#CCCCCC"],
      "#FFFFFF",
    );
    expect(log).toHaveLength(1);
    expect(log[0]).toMatchObject({
      before: "#FFFFFF",
      after: "#CCCCCC",
      at: 1002,
    });
  });

  it("keeps the row's id while merging, so React keeps the same row", () => {
    const first = logEdit(
      [],
      background,
      "light",
      { before: "#FFFFFF", after: "#EEEEEE" },
      stamp(1),
    );
    const merged = logEdit(
      first,
      background,
      "light",
      { before: "#EEEEEE", after: "#DDDDDD" },
      stamp(2),
    );
    expect(merged[0]?.id).toBe(first[0]?.id);
  });

  it("starts a new row for another token, or the same token in another mode", () => {
    let log = drag([], background, "light", ["#EEEEEE"], "#FFFFFF");
    log = drag(log, background, "dark", ["#334155"], "#1E293B");
    log = drag(log, radius, "*", ["12px"], "8px");
    expect(log.map((r) => r.what)).toEqual([
      "Corner radius",
      "Background · Outline · dark",
      "Background · Outline · light",
    ]);
  });

  it("doesn't merge into an older row once something else came between", () => {
    let log = drag([], background, "light", ["#EEEEEE"], "#FFFFFF");
    log = drag(log, radius, "*", ["12px"], "8px");
    log = drag(log, background, "light", ["#DDDDDD"], "#EEEEEE");
    expect(log).toHaveLength(3);
  });

  it("drops the row when a drag ends where it started", () => {
    const log = drag([], radius, "*", ["12px", "8px"], "8px");
    expect(log).toEqual([]);
  });

  it("ignores an edit that changes nothing", () => {
    const log = logEdit(
      [],
      background,
      "light",
      { before: "#FFFFFF", after: "#FFFFFF" },
      stamp(1),
    );
    expect(log).toEqual([]);
  });

  it(`keeps only the newest ${LOG_LIMIT} rows`, () => {
    let log: ChangeEntry[] = [];
    for (let i = 0; i <= LOG_LIMIT; i++) {
      // Alternate tokens so no two edits merge.
      const token = i % 2 === 0 ? background : radius;
      const scope = i % 2 === 0 ? "light" : "*";
      log = logEdit(
        log,
        token,
        scope,
        { before: `a${i}`, after: `b${i}` },
        stamp(i),
      );
    }
    expect(log).toHaveLength(LOG_LIMIT);
    expect(log[0]?.at).toBe(LOG_LIMIT);
    expect(log.at(-1)?.at).toBe(1);
  });
});

describe("logReset", () => {
  it("adds a reset row that names the group and mode", () => {
    const [row] = logReset([], "Outline colors", "light", stamp(9));
    expect(row).toMatchObject({
      what: "Reset Outline colors · light",
      before: "—",
      after: "theme",
    });
    expect(row?.target).toBeUndefined();
  });

  it("never merges an edit into a reset row", () => {
    const reset = logReset([], "borders", "*", stamp(1));
    const log = logEdit(
      reset,
      radius,
      "*",
      { before: "8px", after: "12px" },
      stamp(2),
    );
    expect(log.map((r) => r.what)).toEqual(["Corner radius", "Reset borders"]);
  });
});

describe("isChangeLog", () => {
  it("accepts saved rows, with and without a target", () => {
    const log = [
      ...logEdit([], radius, "*", { before: "8px", after: "12px" }, stamp(2)),
      ...logReset([], "borders", "*", stamp(1)),
    ];
    expect(isChangeLog(JSON.parse(JSON.stringify(log)))).toBe(true);
  });

  it("rejects anything else, so corrupt storage starts clean", () => {
    expect(isChangeLog({})).toBe(false);
    expect(
      isChangeLog([{ id: "x", at: "today", what: "", before: "", after: "" }]),
    ).toBe(false);
    expect(isChangeLog([null])).toBe(false);
  });
});
