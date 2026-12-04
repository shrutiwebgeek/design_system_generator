// The Code tab's button.tsx for each story must work when pasted into a project set
// up with the download. So: draw each story with its default args, put the file
// together the way the tool does, and typecheck every file with the real packages.
import { defaultTokens, mapping, type StoryCode } from "@dsg/design-data";
import { storyFile } from "@dsg/design-data/story-file";
import type {
  StoryArgs,
  StoryCondition,
  StoryControl,
} from "@dsg/design-data/types";
import { render } from "@testing-library/react";
import { join } from "node:path";
import type { ReactNode } from "react";
import ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";
import { storyConditions, storySnippet } from "../preview/snippet.ts";
import { generateComponent } from "../src/generator/generate.ts";
import { TEMPLATES_DIR, templatesWith } from "../src/generator/templates.ts";

type StoryProps = Record<string, unknown>;

interface StoriesModule {
  stories: {
    name: string;
    props?: StoryProps;
    controls: string[];
    render?: (args: StoryArgs, props: StoryProps) => ReactNode;
  }[];
  args: StoryArgs;
  controls: Record<string, StoryControl>;
  render: (args: StoryArgs, props: StoryProps) => ReactNode;
}

const BACKEND = join(TEMPLATES_DIR, "..");

/** Type errors in files that exist only in memory, checked against the backend's packages. */
function typeErrors(files: Map<string, string>): string[] {
  const options: ts.CompilerOptions = {
    strict: true,
    noEmit: true,
    skipLibCheck: true,
    jsx: ts.JsxEmit.ReactJSX,
    module: ts.ModuleKind.ESNext,
    moduleResolution: ts.ModuleResolutionKind.Bundler,
    target: ts.ScriptTarget.ES2022,
    lib: ["lib.es2022.d.ts", "lib.dom.d.ts"],
    types: [],
    // Where a downloaded project keeps the token-aware cn.
    paths: { "@/lib/utils": [join(BACKEND, ".generated/lib/utils.ts")] },
  };
  const host = ts.createCompilerHost(options);
  const getSourceFile = host.getSourceFile.bind(host);
  const fileExists = host.fileExists.bind(host);
  const readFile = host.readFile.bind(host);
  host.getSourceFile = (name, language, ...rest) => {
    const text = files.get(name);
    return text === undefined
      ? getSourceFile(name, language, ...rest)
      : ts.createSourceFile(name, text, language, true, ts.ScriptKind.TSX);
  };
  host.fileExists = (name) => files.has(name) || fileExists(name);
  host.readFile = (name) => files.get(name) ?? readFile(name);
  const program = ts.createProgram([...files.keys()], options, host);
  return ts.getPreEmitDiagnostics(program).map((d) => {
    const where = d.file ? d.file.fileName.replace(BACKEND, "") : "";
    return `${where}: ${ts.flattenDiagnosticMessageText(d.messageText, "\n")}`;
  });
}

/** The arg a story's size comes from: Size, or Icon size on the Icon story. */
function sizeArg(
  module: StoriesModule,
  controls: string[],
): string | undefined {
  return controls.find((key) => {
    const control = module.controls[key];
    return control?.type === "select" && (control.prop ?? key) === "size";
  });
}

describe.each(templatesWith((name) => `${name}.stories.tsx`))(
  "%s: the Code tab's file for each story",
  (name) => {
    let code: StoryCode;
    let pasted: Map<string, string>;
    // What each story's drawn markup has, by its file path in `pasted`.
    let drawnConditions: Map<string, StoryCondition[]>;

    beforeAll(async () => {
      const generated = await generateComponent(name, defaultTokens, mapping);
      if (!generated.storyCode) throw new Error(`no story code for ${name}`);
      code = generated.storyCode;
      const cvaProps = [
        ...new Set(
          Object.keys(code.sections)
            .filter((key) => key !== "base")
            .map((key) => key.split(".")[0] ?? ""),
        ),
      ];
      const module: StoriesModule = await import(
        `./${name}/${name}.stories.tsx`
      );
      pasted = new Map();
      drawnConditions = new Map();
      for (const story of module.stories) {
        const variant = story.props?.variant;
        const arg = sizeArg(module, story.controls);
        const size = arg === undefined ? undefined : module.args[arg];
        if (typeof variant !== "string" || typeof size !== "string") continue;
        const element = (story.render ?? module.render)(
          module.args,
          story.props ?? {},
        );
        // Drawn, like the preview does, to read what its markup has.
        const drawn = render(<>{element}</>);
        const conditions = storyConditions(drawn.container.firstElementChild);
        drawn.unmount();
        const file = storyFile({
          code,
          name: `${name}.tsx`,
          story: story.name,
          variant,
          size,
          snippet: {
            story: story.name,
            ...storySnippet(element, cvaProps),
            conditions,
          },
        });
        const path = join(
          BACKEND,
          ".generated/paste-check",
          `${story.name}.tsx`,
        );
        if (file !== null) {
          pasted.set(path, file);
          drawnConditions.set(path, conditions);
        }
      }
    });

    // Every story that fixes a variant gets a file, and each ends with the story
    // itself as the default export.
    it("builds a file for every story, ending with the story", () => {
      expect(pasted.size).toBeGreaterThan(0);
      for (const file of pasted.values())
        expect(file).toMatch(/export default function \w+Story\(\) \{/);
    });

    // The promise of the Code tab: paste the file into a project set up with the
    // download and it compiles, helpers and their imports included.
    it("typechecks every file as pasted", () => {
      expect(typeErrors(pasted)).toEqual([]);
    }, 30_000);

    // Guards the check above: a story passing variant to the narrowed component
    // must be reported. A typecheck that silently passed would hide real breakage.
    it("reports a story that passes variant", () => {
      const [path = "", file = ""] = [...pasted][0] ?? [];
      const at = file.lastIndexOf("<Button");
      const broken = `${file.slice(0, at)}<Button variant="outline"${file.slice(at + "<Button".length)}`;
      expect(typeErrors(new Map([[path, broken]]))).not.toEqual([]);
    }, 30_000);

    // Classes that only do something with certain markup show only in stories
    // that have it: icon classes with an icon, aria-invalid ones with aria-invalid.
    it("shows a state's classes only when the story's markup triggers it", () => {
      const comments: [StoryCondition, string][] = [
        ["svg", "// Icons inside it"],
        ["dataIcon", "// With an icon at the start or end"],
        ["invalid", "// Invalid (aria-invalid)"],
        ["expanded", "// While its menu is open"],
      ];
      for (const [path, file] of pasted) {
        const has = drawnConditions.get(path) ?? [];
        for (const [condition, comment] of comments)
          expect(file.includes(comment), `${path}: ${condition}`).toBe(
            has.includes(condition),
          );
      }
      // Not vacuous: some story draws an icon, and some doesn't.
      const icons = [...drawnConditions.values()].map((c) => c.includes("svg"));
      expect(icons).toContain(true);
      expect(icons).toContain(false);
    });

    // The narrowed component has variant and size built in, so the story must
    // not pass them: that would be a type error in the pasted file.
    it("leaves variant and size out of the story's JSX", () => {
      for (const file of pasted.values()) {
        const story = file.slice(file.indexOf("export default function"));
        expect(story).not.toMatch(/\b(variant|size)=/);
      }
    });
  },
);
