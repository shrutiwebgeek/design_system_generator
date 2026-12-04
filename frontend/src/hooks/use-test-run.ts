import type { TestRunResponse } from "@dsg/design-data/types";
import { useRunTests } from "@/api";

/** The Run tests button's state, as the terminal needs it. */
export interface TestRun {
  run: () => void;
  running: boolean;
  /** The last finished run; null before the first. */
  result: TestRunResponse | null;
  /** Why the run couldn't happen (not a failing test: those are in `result`). */
  error: string | null;
}

/**
 * The component's predefined test, run on the server against its generated code.
 * Lives in Workspace, so the results stay while you switch tabs.
 */
export function useTestRun(source: string): TestRun {
  const mutation = useRunTests(source);
  return {
    run: () => mutation.mutate(),
    running: mutation.isPending,
    result: mutation.data ?? null,
    error: mutation.error?.message ?? null,
  };
}
