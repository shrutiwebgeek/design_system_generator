import { describe, expect, it } from "vitest";
import { cleanFailure, testRunFrom } from "./test-report.ts";

// The shape Vitest's JSON reporter writes, cut to the fields the tool reads.
const report = {
  testResults: [
    {
      name: "/backend/.generated/button/button.test.tsx",
      message: "",
      startTime: 1000,
      endTime: 1250,
      assertionResults: [
        {
          ancestorTitles: ["Button", "semantics"],
          title: "renders a button",
          status: "passed",
          duration: 12.4,
          failureMessages: [],
        },
        {
          ancestorTitles: ["Button", "interaction"],
          title: "calls onClick when clicked",
          status: "failed",
          duration: 30,
          failureMessages: [
            'AssertionError: expected "spy" to be called once\n\n- Expected\n+ Received\n\n- 1\n+ 0\n    at /backend/.generated/button/button.test.tsx:42:7\n    at runTest',
          ],
        },
        {
          ancestorTitles: ["Button"],
          title: "later",
          status: "todo",
          failureMessages: [],
        },
      ],
    },
  ],
};

describe("testRunFrom", () => {
  // Each test keeps its describe path, so the terminal can show where it sits.
  it("reads every test with its path, status and duration", () => {
    const run = testRunFrom(report, "button.test.tsx");
    expect(
      run.tests.map((t) => [t.path.join(" > "), t.status, t.durationMs]),
    ).toEqual([
      ["Button > semantics > renders a button", "passed", 12],
      ["Button > interaction > calls onClick when clicked", "failed", 30],
      ["Button > later", "skipped", null],
    ]);
    expect(run.durationMs).toBe(250);
    expect(run.error).toBeNull();
  });

  // A failure keeps its message and diff, without the stack trace.
  it("keeps the failure's message and diff, not its stack", () => {
    const failure = testRunFrom(report, "button.test.tsx").tests[1]?.failure;
    expect(failure).toContain('expected "spy" to be called once');
    expect(failure).toContain("+ 0");
    expect(failure).not.toContain("runTest");
  });

  // A file that didn't load fails outside any test; a run with no file at all
  // says so, instead of reading as zero failures.
  it("reports errors outside the tests", () => {
    const broken = {
      testResults: [
        { message: "SyntaxError: Unexpected token", assertionResults: [] },
      ],
    };
    expect(testRunFrom(broken, "x.test.tsx").error).toBe(
      "SyntaxError: Unexpected token",
    );
    expect(testRunFrom({ testResults: [] }, "x.test.tsx").error).toContain(
      "no test file",
    );
    expect(testRunFrom("not a report", "x.test.tsx").tests).toEqual([]);
  });
});

describe("cleanFailure", () => {
  // Colors are the terminal's job, so the report's own escape codes go.
  it("strips colors and the stack", () => {
    expect(
      cleanFailure("\x1b[31mboom\x1b[39m\n    at a.ts:1:1\n    at b.ts:2:2"),
    ).toBe("boom");
  });
});
