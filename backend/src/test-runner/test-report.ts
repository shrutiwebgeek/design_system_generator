import type { TestResult, TestRunResponse } from "@dsg/design-data";

// Vitest's JSON reporter writes Jest's report shape. Read it field by field: it
// comes from another process, so nothing about it is trusted to be typed.
const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null;

const strings = (value: unknown): string[] =>
  Array.isArray(value)
    ? value.filter((v): v is string => typeof v === "string")
    : [];

const records = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter(isRecord) : [];

const numberOr = (value: unknown, fallback: number): number =>
  typeof value === "number" ? value : fallback;

// eslint-disable-next-line no-control-regex -- matching ANSI escape sequences is the point
const ANSI = /\x1b\[[0-9;]*m/g;
const MAX_LINES = 30;

/** A failure message without colors or its stack: the error and its diff. */
export function cleanFailure(message: string): string {
  const lines = message.replace(ANSI, "").split("\n");
  const stack = lines.findIndex((line) => /^\s+at /.test(line));
  const kept = (stack === -1 ? lines : lines.slice(0, stack)).slice(
    0,
    MAX_LINES,
  );
  return kept.join("\n").trimEnd();
}

function resultOf(assertion: Record<string, unknown>): TestResult {
  const title = typeof assertion.title === "string" ? assertion.title : "";
  const failures = strings(assertion.failureMessages).map(cleanFailure);
  return {
    path: [...strings(assertion.ancestorTitles), title],
    status:
      assertion.status === "passed" || assertion.status === "failed"
        ? assertion.status
        : "skipped",
    durationMs:
      typeof assertion.duration === "number"
        ? Math.round(assertion.duration)
        : null,
    failure: failures.length > 0 ? failures.join("\n\n") : null,
  };
}

/**
 * The run as the tool shows it, from Vitest's JSON report: every test with its
 * describe path, status and failure, plus any error outside a test (a file that
 * didn't load). A report with no files says so instead of looking like a pass.
 */
export function testRunFrom(report: unknown, file: string): TestRunResponse {
  const files = isRecord(report) ? records(report.testResults) : [];
  const tests = files.flatMap((f) => records(f.assertionResults).map(resultOf));
  const errors = files
    .map((f) => (typeof f.message === "string" ? cleanFailure(f.message) : ""))
    .filter(Boolean);
  if (files.length === 0) errors.push(`Vitest found no test file for ${file}.`);
  const durationMs = files.reduce(
    (sum, f) =>
      sum +
      numberOr(f.endTime, 0) -
      numberOr(f.startTime, numberOr(f.endTime, 0)),
    0,
  );
  return {
    file,
    tests,
    error: errors.length > 0 ? errors.join("\n\n") : null,
    durationMs: Math.round(durationMs),
  };
}
