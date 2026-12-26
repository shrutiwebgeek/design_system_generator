import type { HsvaColor, HsvColor } from "react-colorful";

// The picker works in HSV (hue 0–360, saturation and value 0–100); tokens store
// #RRGGBB. Conversions are the standard ones.

/** "#2563EB" → { h: 221, s: 84, v: 92 }. Greys come back with hue 0. */
export function hexToHsv(hex: string): HsvColor {
  const [r, g, b] = [1, 3, 5].map(
    (i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255,
  ) as [number, number, number];
  const max = Math.max(r, g, b);
  const delta = max - Math.min(r, g, b);
  let h = 0;
  if (delta > 0) {
    if (max === r) h = ((g - b) / delta) % 6;
    else if (max === g) h = (b - r) / delta + 2;
    else h = (r - g) / delta + 4;
    h = (h * 60 + 360) % 360;
  }
  return { h, s: max === 0 ? 0 : (delta / max) * 100, v: max * 100 };
}

/** { h: 221, s: 84, v: 92 } → "#2563EB" (rounded to the nearest 8-bit channel). */
export function hsvToHex({ h, s, v }: HsvColor): string {
  const value = v / 100;
  const chroma = value * (s / 100);
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = value - chroma;
  const sector = Math.floor((((h % 360) + 360) % 360) / 60);
  const [r, g, b] = [
    [chroma, x, 0],
    [x, chroma, 0],
    [0, chroma, x],
    [0, x, chroma],
    [x, 0, chroma],
    [chroma, 0, x],
  ][sector]!;
  const channel = (c: number) =>
    Math.round((c + m) * 255)
      .toString(16)
      .padStart(2, "0");
  return `#${channel(r!)}${channel(g!)}${channel(b!)}`.toUpperCase();
}

// react-colorful sends hue, saturation and value rounded to whole numbers, so a
// stored grey like #737373 (value 45.1) comes back as 45: compare them rounded.
const same = (a: number, b: number) => Math.round(a) === Math.round(b);
const colorMoved = (prev: HsvColor, next: HsvColor) =>
  !same(next.h, prev.h) || !same(next.s, prev.s) || !same(next.v, prev.v);

/**
 * The picker's next color. Moving only the hue on a white, black or grey does
 * nothing in plain HSV, since those have no saturation; here it also takes the
 * color to full saturation (and full value, from black), so the hue shows. Any
 * other move passes through unchanged.
 */
export function withVisibleHue<T extends HsvColor>(prev: T, next: T): T {
  const hueOnly =
    !same(next.h, prev.h) && same(next.s, prev.s) && same(next.v, prev.v);
  const noHue = prev.s === 0 || prev.v === 0;
  if (!hueOnly || !noHue) return next;
  return { ...next, s: 100, v: prev.v === 0 ? 100 : prev.v };
}

/**
 * A fully transparent color stays invisible whatever its hue, so a move in the
 * square or on the hue slider also makes it opaque. Only the opacity slider sets
 * transparency.
 */
export function withVisibleAlpha(prev: HsvaColor, next: HsvaColor): HsvaColor {
  const stillClear = prev.a === 0 && next.a === 0;
  return stillClear && colorMoved(prev, next) ? { ...next, a: 1 } : next;
}

/**
 * Rounded values also nudge the ones a move didn't touch: an opacity drag turned
 * #60A5FA into #5FA5FA (seen in Chrome, 2026-12-26). Each value the move left alone
 * (the same once rounded) keeps its exact number.
 */
export function keepUnmoved(prev: HsvaColor, next: HsvaColor): HsvaColor {
  return {
    h: same(next.h, prev.h) ? prev.h : next.h,
    s: same(next.s, prev.s) ? prev.s : next.s,
    v: same(next.v, prev.v) ? prev.v : next.v,
    a: same(next.a * 100, prev.a * 100) ? prev.a : next.a,
  };
}
