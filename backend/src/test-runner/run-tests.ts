// The Code tab's Run tests button: a component's predefined test, run the way a
// download would run it. Uses the "generated" Vitest project, which generates each
// component with a test into backend/.generated/ before running it.
import type { TestRunResponse } from "@dsg/design-data";
import { spawn } from "node:child_process";
import { access, mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { hasTemplate, TemplateNotFoundError } from "../generator/generate.ts";
import { TEMPLATES_DIR } from "../generator/templates.ts";
import { testRunFrom } from "./test-report.ts";

const BACKEND = fileURLToPath(new URL("../..", import.meta.url));
const VITEST = join(BACKEND, "node_modules/vitest/vitest.mjs");
const TIMEOUT_MS = 120_000;

/** Vitest didn't finish or didn't write a report: the tool's problem, not the test's. */
export class TestRunError extends Error {}

/** Runs the Vitest CLI in the backend folder and resolves with its stderr, pass or fail. */
function vitest(args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [VITEST, ...args], {
      cwd: BACKEND,
      env: { ...process.env, NO_COLOR: "1", FORCE_COLOR: "0" },
    });
    let stderr = "";
    child.stderr.on("data", (chunk: Buffer) => {
      stderr += chunk.toString();
    });
    child.stdout.resume();
    const timer = setTimeout(() => {
      child.kill();
      reject(new TestRunError(`Vitest took longer than ${TIMEOUT_MS / 1000}s`));
    }, TIMEOUT_MS);
    child.on("error", (error) => {
      clearTimeout(timer);
      reject(error);
    });
    child.on("close", () => {
      clearTimeout(timer);
      resolve(stderr);
    });
  });
}

async function runOnce(source: string): Promise<TestRunResponse> {
  if (!(await hasTemplate(source)))
    throw new TemplateNotFoundError(`No template for "${source}"`);
  const file = `${source}.test.tsx`;
  await access(join(TEMPLATES_DIR, source, file)).catch(() => {
    throw new TemplateNotFoundError(`No predefined test for "${source}"`);
  });

  const dir = await mkdtemp(join(tmpdir(), "dsg-test-run-"));
  const report = join(dir, "report.json");
  try {
    const stderr = await vitest([
      "run",
      "--project",
      "generated",
      "--reporter=json",
      `--outputFile=${report}`,
      `.generated/${source}/${file}`,
    ]);
    const json = await readFile(report, "utf8").catch(() => null);
    if (json === null)
      throw new TestRunError(
        `Vitest stopped without a report.\n${stderr.slice(-2000)}`,
      );
    return testRunFrom(JSON.parse(json), file);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// One run at a time: each run regenerates backend/.generated/, and a second run
// at the same moment would delete the files under the first.
let queue: Promise<unknown> = Promise.resolve();

/** The component's predefined test, run on its generated code. */
export function runComponentTests(source: string): Promise<TestRunResponse> {
  const run = queue.then(() => runOnce(source));
  queue = run.catch(() => undefined);
  return run;
}
