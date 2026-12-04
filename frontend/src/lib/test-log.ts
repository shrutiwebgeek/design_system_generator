import type { TestResult } from "@dsg/design-data/types";
import type { TestRun } from "@/hooks/use-test-run";
import { gray, green, red } from "./ansi";

const MARK: Readonly<Record<TestResult["status"], string>> = {
  passed: green("✓"),
  failed: red("✗"),
  skipped: gray("↓"),
};

/** "semantics › renders a button", without the top describe (the component). */
const nameOf = ({ path }: TestResult): string =>
  (path.length > 1 ? path.slice(1) : path).join(" › ");

const testLines = (test: TestResult): string[] => [
  `${MARK[test.status]} ${nameOf(test)}`,
  ...(test.failure ?? "")
    .split("\n")
    .filter(Boolean)
    .map((line) => `    ${red(line)}`),
];

function summary(tests: TestResult[], durationMs: number): string {
  const failed = tests.filter((t) => t.status === "failed").length;
  const passed = tests.filter((t) => t.status === "passed").length;
  const counts = [
    failed > 0 ? red(`${failed} failed`) : "",
    green(`${passed} passed`),
  ].filter(Boolean);
  return `Tests  ${counts.join(", ")} (${(durationMs / 1000).toFixed(1)}s)`;
}

/**
 * The test terminal as ANSI text: a hint before the first run, the command while it
 * runs, then each test with ✓ or ✗ and, under a failure, its message and diff.
 */
export function testLog(
  file: string,
  component: string,
  { running, result, error }: TestRun,
): string {
  const command = `${gray("❯")} vitest run ${file}`;
  if (running) return [command, "  running…"].join("\n");
  if (error)
    return [command, `${red("✗")} the tests couldn't run: ${error}`].join("\n");
  if (!result)
    return `${gray("❯")} "Run Tests" runs tests defined in ${file} file written for ${component} component.`;
  return [
    command,
    ...result.tests.flatMap(testLines),
    ...(result.error ?? "")
      .split("\n")
      .filter(Boolean)
      .map((line) => red(line)),
    "",
    summary(result.tests, result.durationMs),
  ].join("\n");
}
