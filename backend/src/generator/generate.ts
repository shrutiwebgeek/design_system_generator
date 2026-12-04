import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { GenerateResponse, Mapping, TokenFile } from "@dsg/design-data";
import backendPackage from "../../package.json" with { type: "json" };
import { cvaHeights } from "./size-heights.ts";
import { storyCodeOf } from "./story-code.ts";
import { storyHelpersIn } from "./story-helpers.ts";
import { storyNamesIn } from "./story-names.ts";
import { generateUtilsFile } from "./merge/utils-file.ts";
import { applyClassSwaps } from "./rewrite/class-swaps.ts";
import { createRewriter } from "./rewrite/rewrite.ts";
import { TEMPLATES_DIR } from "./templates.ts";
import { generateThemeCss } from "./theme/theme.ts";

/** Registry names only: lowercase, digits, dashes. Anything else could escape the templates dir. */
const SOURCE_NAME = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

interface TemplateMeta {
  name: string;
  style: string;
  files: { file: string; sha256: string; npmImports: string[] }[];
}

export class TemplateNotFoundError extends Error {}

const readTemplateFile = (source: string, file: string): Promise<string> =>
  readFile(join(TEMPLATES_DIR, source, file), "utf8");

async function readTemplateMeta(source: string): Promise<TemplateMeta> {
  if (!SOURCE_NAME.test(source))
    throw new TemplateNotFoundError(`Invalid component name "${source}"`);
  try {
    const raw = await readTemplateFile(source, "template.json");
    return JSON.parse(raw) as TemplateMeta;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT")
      throw new TemplateNotFoundError(`No template for "${source}"`);
    throw error;
  }
}

export async function hasTemplate(source: string): Promise<boolean> {
  try {
    await readTemplateMeta(source);
    return true;
  } catch (error) {
    if (error instanceof TemplateNotFoundError) return false;
    throw error;
  }
}

async function readOptional(
  source: string,
  file: string,
): Promise<string | null> {
  try {
    return await readTemplateFile(source, file);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw error;
  }
}

/**
 * The template's story names, read without running it. A template can be
 * previewed once it has some; [] without a template or a stories file.
 */
export async function readStoryNames(source: string): Promise<string[]> {
  if (!(await hasTemplate(source))) return [];
  const stories = await readOptional(source, `${source}.stories.tsx`);
  return stories === null ? [] : storyNamesIn(stories);
}

/** npm packages the user installs, with the versions this backend was verified against. */
function dependenciesFor(meta: TemplateMeta): Record<string, string> {
  const installed: Record<string, string> = backendPackage.dependencies;
  // The rewritten component imports @/lib/utils instead of cn, but lib/utils.ts imports cn/config.
  const names = new Set([...meta.files.flatMap((f) => f.npmImports), "cn"]);
  return Object.fromEntries(
    [...names].sort().map((name) => [name, installed[name] ?? "*"]),
  );
}

/** Everything the generator makes. The API response carries neither `shared` nor `stories`. */
export interface GeneratedComponent extends GenerateResponse {
  /** Files every component needs once: theme.css, lib/utils.ts, dependencies.json. */
  shared: Record<string, string>;
  /** The stories file, for the preview only: not shown, not downloaded. null without one. */
  stories: string | null;
}

/**
 * Template → component files + shared files + warnings.
 * Throws TemplateNotFoundError for unknown components, and plain Errors for
 * tokens that don't resolve (missing paths, alias cycles).
 */
export async function generateComponent(
  source: string,
  tokens: TokenFile,
  mapping: Mapping,
): Promise<GeneratedComponent> {
  const meta = await readTemplateMeta(source);
  // Built first so broken tokens fail before any file work.
  const themeCss = generateThemeCss(tokens, mapping);
  const { rewriteSource } = createRewriter(tokens, mapping);

  const files: Record<string, string> = {};
  const warnings = new Map<string, GenerateResponse["warnings"][number]>();
  const addRewritten = (file: string, code: string): void => {
    const result = rewriteSource(code, file);
    files[file] = result.code;
    for (const w of result.warnings) warnings.set(w.original, w);
  };

  for (const { file } of meta.files)
    addRewritten(file, await readTemplateFile(meta.name, file));

  // Where the mapping gives the component tokens of its own, its classes read them.
  const swaps = mapping.components?.[source]?.classes;
  const own = `${source}.tsx`;
  const ownCode = files[own];
  if (swaps && ownCode !== undefined)
    files[own] = applyClassSwaps(ownCode, swaps, own);

  // The predefined test ships as-is: it tests behaviour, not classes.
  const testFile = `${source}.test.tsx`;
  const test = await readOptional(source, testFile);
  if (test !== null) files[testFile] = test;

  // Stories drive the preview and the Controls panel only (her call, 2026-12-03:
  // not on the Code tab, not in the download). Their layout classes still go
  // through the rewrite, so the preview matches the tokens (gap-2 → gap-ds-sm),
  // but their warnings stay out of the terminal, which reports on what ships.
  const storiesFile = `${source}.stories.tsx`;
  const storiesCode = await readOptional(source, storiesFile);
  const stories =
    storiesCode === null ? null : rewriteSource(storiesCode, storiesFile).code;

  // The Code tab's view of the component for one story (story-code.ts), with the
  // components the stories define for themselves (story-helpers.ts).
  const component = files[own];
  const narrowed =
    component === undefined
      ? null
      : storyCodeOf(
          component,
          source,
          cvaHeights(component, tokens, mapping, "size"),
        );
  const storyCode = narrowed && {
    ...narrowed,
    helpers: stories === null ? {} : storyHelpersIn(stories),
  };

  return {
    source,
    files,
    storyCode,
    stories,
    shared: {
      "theme.css": themeCss,
      "lib/utils.ts": generateUtilsFile(mapping),
      "dependencies.json":
        JSON.stringify({ dependencies: dependenciesFor(meta) }, null, 2) + "\n",
    },
    warnings: [...warnings.values()],
  };
}
