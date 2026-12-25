import type { ComponentTokenInfo } from "@dsg/design-data/types";

/** Rows kept per component; the oldest drop off (her call, 2026-12-25). */
export const LOG_LIMIT = 100;

/**
 * One row of the Changes table. The text is stored as shown, so an old row reads
 * the same even after the token's label or scale changes.
 */
export interface ChangeEntry {
  id: string;
  /** When it happened, in ms since the epoch; for merged edits, the last one. */
  at: number;
  /** "token-key@mode" on an edit, so back-to-back edits can merge; none on a reset. */
  target?: string;
  /** "Background · Outline · light", or "Reset Outline colors · light". */
  what: string;
  before: string;
  after: string;
}

/** The history as the panels take it: the rows and the Clear history action. */
export interface ChangeHistory {
  /** Newest first. */
  log: ChangeEntry[];
  onClear: () => void;
}

/** A new row's id and time, made outside state updaters so they stay pure. */
export interface Stamp {
  id: string;
  at: number;
}

const capitalize = (word: string) =>
  word.charAt(0).toUpperCase() + word.slice(1);

/** Shared tokens ("*") are the same in every mode, so they name no mode. */
const withMode = (parts: (string | undefined)[], scope: string) =>
  [...parts, scope === "*" ? undefined : scope].filter(Boolean).join(" · ");

/** A scale step shows its name and value ("md 8px"); anything else, its value. */
export function valueText(token: ComponentTokenInfo, value: string): string {
  const step = token.options?.find((o) => o.value === value);
  return step ? `${step.name} ${step.value}` : value;
}

/** "Background · Outline · light": the token, its variant, and its mode. */
export function editWhat(token: ComponentTokenInfo, scope: string): string {
  return withMode(
    [token.label, token.variant && capitalize(token.variant)],
    scope,
  );
}

/**
 * Adds an edit at the top (newest first). Back-to-back edits to one token in one
 * mode, like a slider drag, merge into one row: the first "before", the latest
 * "after" and time. A row that ends up where it started is dropped.
 */
export function logEdit(
  log: ChangeEntry[],
  token: ComponentTokenInfo,
  scope: string,
  values: { before: string; after: string },
  stamp: Stamp,
): ChangeEntry[] {
  const target = `${token.key}@${scope}`;
  const latest = log[0];
  const merging = latest?.target === target;
  const rest = merging ? log.slice(1) : log;
  const row: ChangeEntry = {
    id: merging ? latest.id : stamp.id,
    at: stamp.at,
    target,
    what: editWhat(token, scope),
    before: merging ? latest.before : valueText(token, values.before),
    after: valueText(token, values.after),
  };
  if (row.before === row.after) return rest;
  return [row, ...rest].slice(0, LOG_LIMIT);
}

/** Adds a Reset row: "Reset Outline colors · light", from "—" back to "theme". */
export function logReset(
  log: ChangeEntry[],
  group: string,
  scope: string,
  stamp: Stamp,
): ChangeEntry[] {
  const row: ChangeEntry = {
    ...stamp,
    what: withMode([`Reset ${group}`], scope),
    before: "—",
    after: "theme",
  };
  return [row, ...log].slice(0, LOG_LIMIT);
}

const isEntry = (value: unknown): value is ChangeEntry => {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  return (
    typeof v.id === "string" &&
    typeof v.at === "number" &&
    (v.target === undefined || typeof v.target === "string") &&
    typeof v.what === "string" &&
    typeof v.before === "string" &&
    typeof v.after === "string"
  );
};

/** Whether saved data is a change log; anything else is thrown away. */
export const isChangeLog = (value: unknown): value is ChangeEntry[] =>
  Array.isArray(value) && value.every(isEntry);
