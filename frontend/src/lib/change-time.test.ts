import { describe, expect, it } from "vitest";
import type { ChangeEntry } from "./change-log";
import { byDay, clockTime, dayLabel, fullTime } from "./change-time";

// Local-time dates, so the results don't depend on the machine's time zone.
const at = (y: number, m: number, d: number, h: number, min: number) =>
  new Date(y, m - 1, d, h, min).getTime();
const now = at(2026, 12, 25, 16, 0);
const en = "en-GB";

describe("dayLabel", () => {
  it("says Today for a change made earlier today", () => {
    expect(dayLabel(at(2026, 12, 25, 14, 32), now, en)).toBe("Today");
  });

  it("says Yesterday for the day before, even just before midnight", () => {
    expect(dayLabel(at(2026, 12, 24, 23, 59), now, en)).toBe("Yesterday");
  });

  it("shows day and month for an older change this year", () => {
    expect(dayLabel(at(2026, 12, 23, 18, 5), now, en)).toBe("23 Dec");
  });

  it("adds the year for a change from another year", () => {
    expect(dayLabel(at(2025, 12, 24, 18, 5), now, en)).toBe("24 Dec 2025");
  });

  it("works across the start of a month", () => {
    const firstOfMonth = at(2026, 12, 1, 9, 0);
    expect(dayLabel(at(2026, 11, 30, 9, 0), firstOfMonth, en)).toBe(
      "Yesterday",
    );
  });
});

describe("clockTime", () => {
  it("shows the time of day", () => {
    expect(clockTime(at(2026, 12, 25, 9, 5), en)).toBe("09:05");
  });

  it("follows the locale's clock", () => {
    expect(clockTime(at(2026, 12, 25, 14, 32), "en-US")).toMatch(
      /^0?2:32\sPM$/,
    );
  });
});

describe("fullTime", () => {
  it("spells out the whole moment for the tooltip", () => {
    expect(fullTime(at(2026, 12, 25, 14, 32), en)).toContain(
      "25 December 2026",
    );
  });
});

describe("byDay", () => {
  const row = (id: string, time: number): ChangeEntry => ({
    id,
    at: time,
    what: id,
    before: "a",
    after: "b",
  });

  it("puts consecutive rows of one day under one heading, keeping the order", () => {
    const log = [
      row("c", at(2026, 12, 25, 14, 0)),
      row("b", at(2026, 12, 25, 9, 0)),
      row("a", at(2026, 12, 24, 18, 0)),
    ];
    expect(
      byDay(log, now, en).map((g) => [g.label, g.rows.map((r) => r.id)]),
    ).toEqual([
      ["Today", ["c", "b"]],
      ["Yesterday", ["a"]],
    ]);
  });

  it("has no groups for an empty history", () => {
    expect(byDay([], now, en)).toEqual([]);
  });
});
