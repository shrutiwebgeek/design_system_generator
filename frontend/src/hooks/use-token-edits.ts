import type { ComponentTokenInfo } from "@dsg/design-data/types";
import { isTokenValues } from "@dsg/design-data/preview-messages";
import { useEffect, useState } from "react";
import {
  isChangeLog,
  logEdit,
  logReset,
  type ChangeEntry,
  type Stamp,
} from "@/lib/change-log";
import { isEdited, withoutScope, type TokenEdits } from "@/lib/token-edits";

const editsKey = (source: string) => `dsg:token-edits:${source}`;
const logKey = (source: string) => `dsg:change-log:${source}`;

function read<T>(key: string, isValid: (v: unknown) => v is T, empty: T): T {
  try {
    const raw = localStorage.getItem(key);
    const parsed: unknown = raw ? JSON.parse(raw) : empty;
    return isValid(parsed) ? parsed : empty;
  } catch {
    return empty; // blocked or corrupt storage: start clean
  }
}

function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Private window or full storage: everything still works until reload.
  }
}

/** Edits and their history change together, in one update, so they can't drift apart. */
interface State {
  edits: TokenEdits;
  log: ChangeEntry[];
}

const stamp = (): Stamp => ({ id: crypto.randomUUID(), at: Date.now() });

/**
 * One component's token edits and the history of them, kept in this browser until
 * the download takes them (saving them to the backend comes later).
 */
export function useTokenEdits(source: string) {
  const [state, setState] = useState<State>(() => ({
    edits: read(editsKey(source), isTokenValues, {}),
    log: read(logKey(source), isChangeLog, []),
  }));

  useEffect(() => write(editsKey(source), state.edits), [source, state.edits]);
  useEffect(() => write(logKey(source), state.log), [source, state.log]);

  const edit = (token: ComponentTokenInfo, scope: string, value: string) => {
    const row = stamp();
    setState(({ edits, log }) => {
      const before = edits[token.key]?.[scope] ?? token.values[scope] ?? "";
      return {
        edits: {
          ...edits,
          [token.key]: { ...edits[token.key], [scope]: value },
        },
        log: logEdit(log, token, scope, { before, after: value }, row),
      };
    });
  };

  /**
   * Back to the theme's values for these tokens, in one mode (or "*" for shared
   * ones). `group` names them in the history: "Outline colors", "borders".
   */
  const reset = (keys: string[], scope: string, group: string) => {
    const row = stamp();
    setState((prev) =>
      isEdited(prev.edits, keys, scope)
        ? {
            edits: withoutScope(prev.edits, keys, scope),
            log: logReset(prev.log, group, scope, row),
          }
        : prev,
    );
  };

  /** Empties the history; the edits stay as they are. */
  const clearLog = () => setState((prev) => ({ ...prev, log: [] }));

  return { edits: state.edits, edit, reset, log: state.log, clearLog };
}

export type TokenEditsState = ReturnType<typeof useTokenEdits>;
