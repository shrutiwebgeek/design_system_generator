import { describe, expect, it } from "vitest";
import { changeTime, fullTime } from "./change-time";

// Local-time dates, so the results don't depend on the machine's time zone.
const at = (y: number, m: number, d: number, h: number, min: number) =>
  new Date(y, m - 1, d, h, min).getTime();
const now = at(2026, 12, 25, 16, 0);
const en = "en-GB";

describe("changeTime", () => {
  it("says Today for a change made earlier today", () => {
    expect(changeTime(at(2026, 12, 25, 14, 32), now, en)).toBe("Today 14:32");
  });

  it("says Yesterday for the day before, even just before midnight", () => {
    expect(changeTime(at(2026, 12, 24, 23, 59), now, en)).toBe(
      "Yesterday 23:59",
    );
  });

  it("shows day and month for an older change this year", () => {
    expect(changeTime(at(2026, 12, 23, 18, 5), now, en)).toBe("23 Dec 18:05");
  });

  it("adds the year for a change from another year", () => {
    expect(changeTime(at(2025, 12, 24, 18, 5), now, en)).toBe(
      "24 Dec 2025 18:05",
    );
  });

  it("works across the start of a month", () => {
    const firstOfMonth = at(2026, 12, 1, 9, 0);
    expect(changeTime(at(2026, 11, 30, 9, 0), firstOfMonth, en)).toBe(
      "Yesterday 09:00",
    );
  });

  it("follows the locale's clock", () => {
    expect(changeTime(at(2026, 12, 25, 14, 32), now, "en-US")).toMatch(
      /^Today 0?2:32\sPM$/,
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
