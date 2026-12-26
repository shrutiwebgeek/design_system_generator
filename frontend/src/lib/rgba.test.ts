import { describe, expect, it } from "vitest";
import { hexaText, hsvaToRgba, parseHexa, rgbaToHsva, toHexa } from "./rgba";

describe("parseHexa / toHexa", () => {
  it("reads 6 and 8 digits, with or without #, any case", () => {
    expect(parseHexa("#2563EB")).toEqual({ r: 37, g: 99, b: 235, a: 1 });
    expect(parseHexa("2563ebcc")).toEqual({
      r: 37,
      g: 99,
      b: 235,
      a: 204 / 255,
    });
  });

  it("rejects anything else", () => {
    for (const text of ["#256", "#2563EBC", "#GG63EB", "rgb(1,2,3)", ""])
      expect(parseHexa(text)).toBeNull();
  });

  it("writes opaque colors as 6 digits and see-through ones as 8", () => {
    expect(toHexa({ r: 37, g: 99, b: 235, a: 1 })).toBe("#2563EB");
    expect(toHexa({ r: 37, g: 99, b: 235, a: 0.8 })).toBe("#2563EBCC");
    expect(toHexa({ r: 0, g: 0, b: 0, a: 0 })).toBe("#00000000");
  });

  it("clamps out-of-range channels", () => {
    expect(toHexa({ r: 300, g: -5, b: 128.4, a: 2 })).toBe("#FF0080");
  });

  it("round-trips stored token values", () => {
    for (const value of ["#2563EB", "#60A5FACC", "#00000000", "#991B1B1A"])
      expect(toHexa(parseHexa(value)!)).toBe(value);
  });
});

describe("rgbaToHsva / hsvaToRgba", () => {
  it("keeps the color and its alpha through HSV", () => {
    const rgba = parseHexa("#60A5FACC")!;
    expect(toHexa(hsvaToRgba(rgbaToHsva(rgba)))).toBe("#60A5FACC");
  });

  it("gives greys the hue the slider already had", () => {
    expect(rgbaToHsva(parseHexa("#737373")!, 200).h).toBe(200);
    expect(rgbaToHsva(parseHexa("#2563EB")!, 200).h).not.toBe(200);
  });
});

describe("hexaText", () => {
  it("always shows 8 digits", () => {
    expect(hexaText(parseHexa("#2563EB")!)).toBe("#2563EBFF");
    expect(hexaText(parseHexa("#2563EBCC")!)).toBe("#2563EBCC");
  });
});
