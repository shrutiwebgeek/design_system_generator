import type { RewriteWarning, WarningReason } from "@dsg/design-data/types";
import { gray, green, yellow } from "./ansi";

const REASONS: Readonly<Record<WarningReason, string>> = {
  snapped: "off the scale, snapped to the nearest token",
  unmapped: "no token for this step, kept as is",
  arbitrary: "arbitrary value, can't map to a token, kept as is",
};

const warningLines = ({ original, replacement, reason }: RewriteWarning) => [
  `${yellow("warn")}  ${replacement ? `${original} → ${replacement}` : original}`,
  `      ${REASONS[reason]}`,
];

function summary(count: number): string {
  if (count === 0) return "done, every class mapped onto a token";
  return `done with ${count} ${count === 1 ? "warning" : "warnings"}`;
}

/** The rewrite log as ANSI text, so the code block colors it like a terminal. */
export function terminalLog(
  source: string,
  warnings: RewriteWarning[],
): string {
  return [
    `${gray("❯")} wrote ${source} component from pre-defined tokens. Warning displays token that couldn't be mapped.`,
    ...warnings.flatMap(warningLines),
    `${green("✔")} ${summary(warnings.length)}`,
  ].join("\n");
}
