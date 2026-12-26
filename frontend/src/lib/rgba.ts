import type { HsvaColor } from "react-colorful";
import { hexToHsv, hsvToHex } from "./hsv";

/** A token color's channels: r, g, b 0–255, a 0–1. */
export interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

const HEXA = /^#?([0-9a-f]{6})([0-9a-f]{2})?$/i;

/** "#2563EBCC" (or "2563ebcc", or 6 digits for opaque) → its channels; null otherwise. */
export function parseHexa(text: string): Rgba | null {
  const match = HEXA.exec(text.trim());
  if (!match?.[1]) return null;
  const n = Number.parseInt(match[1], 16);
  const alpha = match[2] === undefined ? 255 : Number.parseInt(match[2], 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255, a: alpha / 255 };
}

/** Channels → the stored form: "#RRGGBB" when opaque, else "#RRGGBBAA". */
export function toHexa({ r, g, b, a }: Rgba): string {
  const byte = (n: number) =>
    Math.round(Math.min(255, Math.max(0, n)))
      .toString(16)
      .padStart(2, "0");
  const alpha = Math.round(Math.min(1, Math.max(0, a)) * 255);
  return `#${byte(r)}${byte(g)}${byte(b)}${alpha === 255 ? "" : byte(alpha)}`.toUpperCase();
}

/**
 * Channels → the picker's HSVA. White, black and greys have no hue of their own;
 * they take `keepHue`, so the hue slider stays where it was.
 */
export function rgbaToHsva(rgba: Rgba, keepHue = 0): HsvaColor {
  const hsv = hexToHsv(toHexa({ ...rgba, a: 1 }));
  return { ...hsv, h: hsv.s === 0 ? keepHue : hsv.h, a: rgba.a };
}

/** The HEXA field always shows all 8 digits: #2563EB → "#2563EBFF". */
export function hexaText(rgba: Rgba): string {
  const value = toHexa(rgba);
  return value.length === 7 ? `${value}FF` : value;
}

export function hsvaToRgba({ a, ...hsv }: HsvaColor): Rgba {
  const rgb = parseHexa(hsvToHex(hsv))!;
  return { ...rgb, a };
}
