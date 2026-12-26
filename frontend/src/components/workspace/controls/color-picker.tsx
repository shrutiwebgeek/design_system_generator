import { Popover } from "@base-ui/react/popover";
import { useState } from "react";
import { HsvaColorPicker, type HsvaColor } from "react-colorful";
import { splitColor } from "@/lib/color-value";
import { keepUnmoved, withVisibleAlpha, withVisibleHue } from "@/lib/hsv";
import {
  hsvaToRgba,
  parseHexa,
  rgbaToHsva,
  toHexa,
  type Rgba,
} from "@/lib/rgba";
import * as styles from "@/styles/workspace.styles";
import { ColorValues } from "./color-values";

interface ColorPickerProps {
  label: string;
  /** The stored color: #RRGGBB, or #RRGGBBAA when see-through. */
  value: string;
  onChange: (value: string) => void;
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };

/**
 * The swatch, and an in-page picker in a popover: a saturation square, a hue
 * slider, an opacity slider, and the color as RGBA and HEXA values. Not the
 * browser's own picker: moving the hue on white, black or grey adds saturation
 * here, so the hue shows (lib/hsv.ts). The picker keeps its own hue, so the slider
 * doesn't jump back to red on a grey.
 */
export function ColorPicker({ label, value, onChange }: ColorPickerProps) {
  const [hsva, setHsva] = useState<HsvaColor>(() =>
    rgbaToHsva(parseHexa(value) ?? BLACK),
  );
  // Follow changes made elsewhere (the Controls fields, a reset), not our own picks.
  const [seen, setSeen] = useState(value);
  if (value !== seen) {
    setSeen(value);
    const rgba = parseHexa(value);
    if (rgba && toHexa(rgba) !== toHexa(hsvaToRgba(hsva)))
      setHsva(rgbaToHsva(rgba, hsva.h));
  }

  const commit = (next: HsvaColor) => {
    const picked = toHexa(hsvaToRgba(next));
    setHsva(next);
    setSeen(picked);
    onChange(picked);
  };

  const { hex, opacity } = splitColor(value);
  // Nothing to show when it's fully transparent: crossed out, not black.
  const unset = hex === null || opacity === 0;

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`${label}: pick a color`}
        className={unset ? styles.swatchUnset : styles.swatch}
      >
        {!unset && (
          <span aria-hidden="true" className={styles.swatchFill}>
            <span
              className={styles.swatchColor}
              // The stored value, so a see-through color keeps its alpha.
              style={{ backgroundColor: value }}
            />
          </span>
        )}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={6}>
          <Popover.Popup
            aria-label={`${label} color`}
            className={styles.pickerPopup}
          >
            <HsvaColorPicker
              color={hsva}
              onChange={(sent) => {
                const next = keepUnmoved(hsva, sent);
                commit(withVisibleAlpha(hsva, withVisibleHue(hsva, next)));
              }}
              className={styles.pickerArea}
            />
            <ColorValues
              label={label}
              rgba={hsvaToRgba(hsva)}
              onChange={(rgba) => commit(rgbaToHsva(rgba, hsva.h))}
            />
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
