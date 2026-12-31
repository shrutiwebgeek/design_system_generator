import type {
  ComponentTokenInfo,
  PreviewReadyMessage,
  StoryArgs,
  StoryInfo,
} from "@dsg/design-data/types";
import { RotateCcwIcon } from "lucide-react";
import type { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import type { TokenEditsState } from "@/hooks/use-token-edits";
import { currentValue, isEdited, scopeOf } from "@/lib/token-edits";
import { note } from "@/styles/atoms";
import * as styles from "@/styles/workspace.styles";
import { IconTip } from "../icon-tip";
import { ArgControl } from "./arg-control";
import { ControlsColumn } from "./controls-column";
import { TokenControl } from "./token-control";

interface ControlsPanelProps {
  /** What the preview reported; null until it has loaded. */
  info: PreviewReadyMessage | null;
  story: StoryInfo | undefined;
  args: StoryArgs | undefined;
  onArgsChange: (args: StoryArgs) => void;
  /** The mode on screen: color edits apply to it. */
  mode: string | undefined;
  tokens: Pick<
    TokenEditsState,
    "edits" | "edit" | "reset" | "log" | "clearLog"
  >;
}

// Beside the section titles: which settings follow the story and which don't.
const EVERY_STORY = "stays the same in every story";

const capitalize = (word: string) =>
  word.charAt(0).toUpperCase() + word.slice(1);

/**
 * The Control Panel: the only place a designer changes the component. It sits in
 * the right column's first tab; History of those changes is the second.
 */
export function ControlsPanel({
  info,
  story,
  args,
  onArgsChange,
  mode,
  tokens,
}: ControlsPanelProps) {
  const history = { log: tokens.log, onClear: tokens.clearLog };
  if (!info || !story || !args || !mode)
    return (
      <ControlsColumn history={history}>
        <p className={note}>Loading controls…</p>
      </ControlsColumn>
    );

  const colors = info.tokens.filter((t) => t.variant === story.variant);
  const shape = info.tokens.filter((t) => t.variant === undefined);
  const keysOf = (list: ComponentTokenInfo[]) => list.map((t) => t.key);
  const tokenControl = (token: ComponentTokenInfo) => (
    <TokenControl
      key={token.key}
      token={token}
      value={currentValue(token, tokens.edits, mode)}
      onChange={(value) => tokens.edit(token, scopeOf(token, mode), value)}
    />
  );
  // How a reset reads in the change history: "Reset Outline colors · light".
  const colorGroup = story.variant
    ? `${capitalize(story.variant)} colors`
    : "colors";
  const others = info.modes.filter((m) => m !== mode);
  const otherPalette =
    others.length === 1
      ? `To edit the ${others[0]} mode palette, switch the preview to ${others[0]} mode.`
      : "To edit another palette, switch the preview's mode.";

  return (
    <ControlsColumn history={history}>
      <Section title="Props" scope={EVERY_STORY}>
        {Object.entries(info.controls)
          .filter(([name]) => story.controls.includes(name))
          .map(([name, control]) => (
            <ArgControl
              key={name}
              control={control}
              value={args[name]}
              onChange={(value) => onArgsChange({ ...args, [name]: value })}
            />
          ))}
      </Section>
      {colors.length > 0 && (
        <Section
          title="Colors"
          scope="set per story"
          note={`${capitalize(mode)} mode palette displayed. ${otherPalette} Click a color's swatch to change it and its opacity.`}
          action={
            <ResetButton
              label={`Reset ${story.variant ?? ""} colors (${mode} mode)`}
              disabled={!isEdited(tokens.edits, keysOf(colors), mode)}
              onReset={() => tokens.reset(keysOf(colors), mode, colorGroup)}
            />
          }
        >
          {colors.map(tokenControl)}
        </Section>
      )}
      {shape.length > 0 && (
        <Section
          title="Borders"
          scope={EVERY_STORY}
          action={
            <ResetButton
              label="Reset borders"
              disabled={!isEdited(tokens.edits, keysOf(shape), "*")}
              onReset={() => tokens.reset(keysOf(shape), "*", "borders")}
            />
          }
        >
          {shape.map(tokenControl)}
        </Section>
      )}
    </ControlsColumn>
  );
}

interface SectionProps {
  title: string;
  /** Beside the title, muted: whether the settings change with the story. */
  scope: string;
  /** Beside the title, on the right. */
  action?: ReactNode;
  /** Under the title. */
  note?: string;
  children: ReactNode;
}

function Section({ title, scope, action, note: text, children }: SectionProps) {
  return (
    <section aria-label={title} className={styles.controlSection}>
      <div>
        <div className={styles.sectionHeader}>
          <div className={styles.sectionHeading}>
            <h2 className={styles.sectionTitle}>{title}</h2>
            <span className={styles.sectionScope}>– {scope}</span>
          </div>
          {action}
        </div>
        {text && <p className={styles.sectionNote}>{text}</p>}
      </div>
      {children}
    </section>
  );
}

interface ResetButtonProps {
  label: string;
  disabled: boolean;
  onReset: () => void;
}

/** Disabled until there's something to reset, but still focusable, so its tooltip explains it. */
function ResetButton({ label, disabled, onReset }: ResetButtonProps) {
  return (
    <IconTip label={disabled ? `${label}: nothing changed yet` : label}>
      <Button
        variant="ghost"
        size="icon-sm"
        disabled={disabled}
        focusableWhenDisabled
        aria-label={label}
        onClick={onReset}
        className={styles.disabledIconButton}
      >
        <RotateCcwIcon aria-hidden="true" />
      </Button>
    </IconTip>
  );
}
