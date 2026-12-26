import { useId, useState } from "react";
import { Input } from "@/components/ui/input";
import { hexaText, parseHexa, toHexa, type Rgba } from "@/lib/rgba";
import * as styles from "@/styles/workspace.styles";

interface ColorValuesProps {
  label: string;
  rgba: Rgba;
  onChange: (rgba: Rgba) => void;
}

const CHANNELS = [
  { key: "r", short: "R", name: "red" },
  { key: "g", short: "G", name: "green" },
  { key: "b", short: "B", name: "blue" },
] as const;

/**
 * The picked color as values to read or type: R, G, B (0–255) and A (opacity,
 * 0–100%), then the same color as an 8-digit HEXA. Typed values apply once valid.
 */
export function ColorValues({ label, rgba, onChange }: ColorValuesProps) {
  // A new R, G or B on a fully transparent color would stay invisible, so it comes
  // in opaque, as in the Controls hex field. A and HEXA apply exactly as typed.
  const setChannel = (key: "r" | "g" | "b", n: number) =>
    onChange({ ...rgba, [key]: n, a: rgba.a === 0 ? 1 : rgba.a });

  return (
    <div className={styles.pickerValues}>
      <div className={styles.channelRow}>
        {CHANNELS.map(({ key, short, name }) => (
          <ChannelInput
            key={key}
            short={short}
            name={`${label} ${name}, 0 to 255`}
            value={rgba[key]}
            max={255}
            onCommit={(n) => setChannel(key, n)}
          />
        ))}
        <ChannelInput
          short="A"
          name={`${label} alpha, in percent`}
          value={Math.round(rgba.a * 100)}
          max={100}
          suffix="%"
          onCommit={(n) => onChange({ ...rgba, a: n / 100 })}
        />
      </div>
      <HexaInput label={label} rgba={rgba} onChange={onChange} />
    </div>
  );
}

interface ChannelInputProps {
  short: string;
  name: string;
  value: number;
  max: number;
  suffix?: string;
  onCommit: (n: number) => void;
}

function ChannelInput({
  short,
  name,
  value,
  max,
  suffix,
  onCommit,
}: ChannelInputProps) {
  const id = useId();
  // What's typed, until it's valid or the field loses focus.
  const [draft, setDraft] = useState<string | null>(null);
  const valid = (text: string) => /^\d{1,3}$/.test(text) && Number(text) <= max;

  return (
    <div className={styles.channelField}>
      <label htmlFor={id} className={styles.channelLabel}>
        {short}
      </label>
      <div className={styles.channelBox}>
        <Input
          id={id}
          type="number"
          inputMode="numeric"
          min={0}
          max={max}
          step={1}
          aria-label={name}
          value={draft ?? String(value)}
          aria-invalid={draft !== null && !valid(draft)}
          onChange={(e) => {
            const next = e.target.value;
            setDraft(next);
            if (valid(next)) onCommit(Number(next));
          }}
          onBlur={() => setDraft(null)}
          className={suffix ? styles.channelInputSuffixed : styles.channelInput}
        />
        {suffix && (
          <span aria-hidden="true" className={styles.channelSuffix}>
            {suffix}
          </span>
        )}
      </div>
    </div>
  );
}

interface HexaInputProps {
  label: string;
  rgba: Rgba;
  onChange: (rgba: Rgba) => void;
}

/** 8 digits apply as typed. 6 wait for Enter or blur, so typing on to 8 doesn't flash opaque. */
const HEXA8 = /^#?[0-9a-f]{8}$/i;

function HexaInput({ label, rgba, onChange }: HexaInputProps) {
  const id = useId();
  const [draft, setDraft] = useState<string | null>(null);

  const finish = () => {
    const typed = draft === null ? null : parseHexa(draft);
    if (typed && toHexa(typed) !== toHexa(rgba)) onChange(typed);
    setDraft(null);
  };

  return (
    <div className={styles.hexaRow}>
      <label htmlFor={id} className={styles.channelLabel}>
        HEXA
      </label>
      <Input
        id={id}
        aria-label={`${label} as HEXA, like #2563EBCC`}
        value={draft ?? hexaText(rgba)}
        spellCheck={false}
        aria-invalid={draft !== null && parseHexa(draft) === null}
        onChange={(e) => {
          const next = e.target.value;
          setDraft(next);
          const typed = parseHexa(next);
          if (typed && HEXA8.test(next.trim())) onChange(typed);
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter") finish();
        }}
        onBlur={finish}
        className={styles.hexaInput}
      />
    </div>
  );
}
