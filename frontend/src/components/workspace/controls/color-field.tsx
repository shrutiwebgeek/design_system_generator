import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { joinColor, splitColor } from "@/lib/color-value";
import * as styles from "@/styles/workspace.styles";
import { ColorPicker } from "./color-picker";

interface ColorFieldProps {
  label: string;
  /** A hex color, #RRGGBB or #RRGGBBAA (see-through). */
  value: string;
  onChange: (value: string) => void;
}

/** 6 digits only: #ff0 is valid CSS too, and would flash the button yellow mid-typing. */
const HEX = /^#[0-9a-f]{6}$/i;

/**
 * A swatch that opens the in-page picker, where opacity is set too, and the color as
 * a 6-digit hex. A typed hex applies once it's valid and keeps the opacity; until
 * then the field shows an error tooltip.
 */
export function ColorField({ label, value, onChange }: ColorFieldProps) {
  const id = useId();
  const errorId = useId();
  // What's typed, until it's valid or the field loses focus.
  const [hexDraft, setHexDraft] = useState<string | null>(null);
  const invalid = hexDraft !== null && !HEX.test(hexDraft);

  const { hex, opacity } = splitColor(value);
  // A new color on a fully transparent value would stay invisible, so it comes in opaque.
  const setColor = (next: string) =>
    onChange(joinColor(next, opacity === 0 ? 100 : opacity));

  return (
    <div className={styles.controlField}>
      <Label htmlFor={id}>{label}</Label>
      <div className={styles.colorRow}>
        <ColorPicker label={label} value={value} onChange={onChange} />
        <Tooltip open={invalid}>
          <TooltipTrigger
            render={
              <Input
                id={id}
                value={hexDraft ?? hex ?? ""}
                spellCheck={false}
                aria-invalid={invalid}
                aria-describedby={invalid ? errorId : undefined}
                onChange={(e) => {
                  const next = e.target.value;
                  setHexDraft(next);
                  if (HEX.test(next)) setColor(next);
                }}
                onBlur={() => setHexDraft(null)}
              />
            }
          />
          <TooltipContent
            id={errorId}
            side="bottom"
            className={styles.errorTip}
          >
            Use a 6-digit hex color, like #64748B.
          </TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}
