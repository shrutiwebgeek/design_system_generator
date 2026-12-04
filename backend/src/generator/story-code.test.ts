import { defaultTokens, mapping, type StoryCode } from "@dsg/design-data";
import ts from "typescript";
import { beforeAll, describe, expect, it } from "vitest";
import { generateComponent } from "./generate.ts";
import { cvaStrings } from "./rewrite/class-swaps.ts";
import { storyCodeOf } from "./story-code.ts";

/** A section with every part, as the full component would have it. */
const textOf = (code: StoryCode, key: string): string =>
  (code.sections[key] ?? []).map((part) => part.text).join("\n");

/** The Code tab's file for one story: what the tool puts together. */
const assemble = (code: StoryCode, keys: string[]): string =>
  code.head + keys.map((k) => textOf(code, k)).join("\n\n") + code.tail;

/** The classes in a section's quoted lines, comments left out. */
const classesIn = (section: string): string[] =>
  [...section.matchAll(/"([^"]*)"/g)].flatMap((m) => (m[1] ?? "").split(" "));

describe("storyCodeOf, on the generated button", () => {
  let generated: string;
  let code: StoryCode;
  beforeAll(async () => {
    const result = await generateComponent("button", defaultTokens, mapping);
    generated = result.files["button.tsx"] ?? "";
    if (!result.storyCode) throw new Error("no story code for the button");
    code = result.storyCode;
  });

  // What the Code tab shows for the Outline story at size lg: no cva left, the
  // variant props gone, the classes inside cn() with className last.
  it("takes cva out and puts the story's classes in cn()", () => {
    const file = assemble(code, ["base", "variant.outline", "size.lg"]);

    expect(file).not.toMatch(
      /cva|buttonVariants|VariantProps|class-variance-authority/,
    );
    expect(file).toContain(
      "function Button({\n  className,\n  ...props\n}: ButtonPrimitive.Props) {",
    );
    expect(file).toContain("// Every button: layout, shape and text");
    expect(file).toContain("// Outline variant: colors");
    expect(file).toContain("// Size lg: 40px high");
    expect(file).toMatch(/:pl-ds-sm",\n\s+className,\n\s+\)\}/);
    expect(file).toContain("export { Button }");
  });

  // Every variant at every size still parses as TSX: what's shown is real code.
  it("is valid TSX for every variant and size", () => {
    const keys = Object.keys(code.sections);
    for (const variant of keys.filter((k) => k.startsWith("variant.")))
      for (const size of keys.filter((k) => k.startsWith("size."))) {
        const { diagnostics = [] } = ts.transpileModule(
          assemble(code, ["base", variant, size]),
          {
            reportDiagnostics: true,
            compilerOptions: { jsx: ts.JsxEmit.ReactJSX },
          },
        );
        expect(diagnostics, `${variant} + ${size}`).toEqual([]);
      }
  });

  // Regrouping by state only moves classes around: each section holds exactly
  // the classes of its cva entry, none lost, none added.
  it("keeps every class of every cva entry", () => {
    const source = ts.createSourceFile(
      "b.tsx",
      generated,
      ts.ScriptTarget.Latest,
      true,
      ts.ScriptKind.TSX,
    );
    const entries = cvaStrings(source);
    expect(Object.keys(code.sections)).toEqual([...entries.keys()]);
    for (const [key, node] of entries)
      expect(classesIn(textOf(code, key)).sort(), key).toEqual(
        node.text.split(/\s+/).filter(Boolean).sort(),
      );
  });
});

describe("storyCodeOf", () => {
  // A component without cva has nothing to narrow: the Code tab shows it as is.
  it("returns null without a cva call", () => {
    expect(
      storyCodeOf("export function X() { return null }", "x", {}),
    ).toBeNull();
  });
});
