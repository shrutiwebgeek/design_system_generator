import { describe, expect, it } from "vitest";
import {
  hexToHsv,
  hsvToHex,
  keepUnmoved,
  withVisibleAlpha,
  withVisibleHue,
} from "./hsv";

describe("hexToHsv / hsvToHex", () => {
  it("round-trips token colors", () => {
    for (const hex of [
      "#2563EB",
      "#60A5FA",
      "#FFFFFF",
      "#000000",
      "#737373",
      "#DC2626",
    ])
      expect(hsvToHex(hexToHsv(hex))).toBe(hex);
  });

  it("gives greys no saturation", () => {
    expect(hexToHsv("#FFFFFF")).toMatchObject({ s: 0, v: 100 });
    expect(hexToHsv("#000000")).toMatchObject({ s: 0, v: 0 });
  });

  it("draws pure hues", () => {
    expect(hsvToHex({ h: 0, s: 100, v: 100 })).toBe("#FF0000");
    expect(hsvToHex({ h: 120, s: 100, v: 100 })).toBe("#00FF00");
    expect(hsvToHex({ h: 240, s: 100, v: 100 })).toBe("#0000FF");
  });
});

describe("withVisibleHue", () => {
  it("adds full saturation when the hue moves on white", () => {
    const white = hexToHsv("#FFFFFF");
    const next = withVisibleHue(white, { ...white, h: 120 });
    expect(hsvToHex(next)).toBe("#00FF00");
  });

  it("adds full saturation and value when the hue moves on black", () => {
    const black = hexToHsv("#000000");
    expect(hsvToHex(withVisibleHue(black, { ...black, h: 240 }))).toBe(
      "#0000FF",
    );
  });

  it("keeps a grey's brightness", () => {
    const grey = hexToHsv("#737373");
    expect(withVisibleHue(grey, { ...grey, h: 30 })).toMatchObject({
      s: 100,
      v: grey.v,
    });
  });

  it("leaves a real color's hue move alone", () => {
    const blue = hexToHsv("#2563EB");
    const next = { ...blue, h: 0 };
    expect(withVisibleHue(blue, next)).toBe(next);
  });

  it("leaves moves in the square alone, even on white", () => {
    const white = hexToHsv("#FFFFFF");
    const next = { h: 0, s: 40, v: 80 };
    expect(withVisibleHue(white, next)).toBe(next);
  });

  it("spots a hue move on a grey when the picker sends rounded values", () => {
    const grey = hexToHsv("#737373"); // value 45.1; the picker sends 45
    const sent = { h: 200, s: 0, v: Math.round(grey.v) };
    expect(withVisibleHue(grey, sent)).toMatchObject({ s: 100 });
  });
});

describe("withVisibleAlpha", () => {
  const clear = { ...hexToHsv("#000000"), a: 0 };

  it("makes a fully transparent color opaque when its color moves", () => {
    expect(withVisibleAlpha(clear, { ...clear, h: 120 })).toMatchObject({
      a: 1,
    });
    expect(withVisibleAlpha(clear, { ...clear, s: 50, v: 50 })).toMatchObject({
      a: 1,
    });
  });

  it("leaves the opacity slider alone", () => {
    const next = { ...clear, a: 0.4 };
    expect(withVisibleAlpha(clear, next)).toBe(next);
  });

  it("leaves see-through colors alone", () => {
    const half = { ...hexToHsv("#2563EB"), a: 0.5 };
    const next = { ...half, h: 10 };
    expect(withVisibleAlpha(half, next)).toBe(next);
  });
});

describe("keepUnmoved", () => {
  const blue = { ...hexToHsv("#60A5FA"), a: 1 };
  // What react-colorful sends: every value rounded.
  const rounded = (c: typeof blue, change: Partial<typeof blue>) => ({
    h: Math.round(c.h),
    s: Math.round(c.s),
    v: Math.round(c.v),
    a: Math.round(c.a * 100) / 100,
    ...change,
  });

  it("keeps the color exact when only the opacity moves", () => {
    const next = keepUnmoved(blue, rounded(blue, { a: 0.5 }));
    expect(hsvToHex(next)).toBe("#60A5FA");
    expect(next.a).toBe(0.5);
  });

  it("takes the values that did move", () => {
    const next = keepUnmoved(blue, rounded(blue, { s: 20, v: 40 }));
    expect(next).toMatchObject({ h: blue.h, s: 20, v: 40, a: 1 });
  });

  it("keeps a tiny opacity that rounding would zero", () => {
    const faint = { ...blue, a: 1 / 255 };
    expect(keepUnmoved(faint, rounded(faint, { h: 10 })).a).toBe(1 / 255);
  });
});
