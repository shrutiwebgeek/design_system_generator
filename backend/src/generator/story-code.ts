import type { StoryCode } from "@dsg/design-data";
import ts from "typescript";
import { formatSection } from "./class-groups.ts";
import { cvaStrings } from "./rewrite/class-swaps.ts";

/** What this file works out; the stories' helpers are added by generate.ts. */
export type NarrowedComponent = Omit<StoryCode, "helpers">;

interface Edit {
  start: number;
  end: number;
  text: string;
}

const SLOT = "\u0000classes\u0000";

const capitalize = (word: string): string =>
  word.charAt(0).toUpperCase() + word.slice(1);

/** "base" → "Every button: …", "variant.outline" → "Outline variant: colors", "size.lg" → "Size lg: 40px high". */
function titleOf(
  key: string,
  source: string,
  heights: Record<string, string>,
): string {
  if (key === "base") return `Every ${source}: layout, shape and text`;
  const [group = "", value = ""] = key.split(".");
  if (group === "variant") return `${capitalize(value)} variant: colors`;
  const height = group === "size" ? heights[value] : undefined;
  return height
    ? `${capitalize(group)} ${value}: ${height} high`
    : `${capitalize(group)} ${value}`;
}

/** The `const x = cva(…)` statement and the name it binds. */
function findCva(
  file: ts.SourceFile,
): { statement: ts.VariableStatement; name: string } | undefined {
  for (const statement of file.statements) {
    if (!ts.isVariableStatement(statement)) continue;
    for (const decl of statement.declarationList.declarations)
      if (
        ts.isIdentifier(decl.name) &&
        decl.initializer &&
        ts.isCallExpression(decl.initializer) &&
        decl.initializer.expression.getText(file) === "cva"
      )
        return { statement, name: decl.name.text };
  }
  return undefined;
}

/** Every node in the file that passes `test`. */
function findAll<T extends ts.Node>(
  root: ts.Node,
  test: (node: ts.Node) => node is T,
): T[] {
  const found: T[] = [];
  const visit = (node: ts.Node): void => {
    if (test(node)) found.push(node);
    ts.forEachChild(node, visit);
  };
  visit(root);
  return found;
}

/** The whole statement, with the blank lines before it. */
const removeStatement = (node: ts.Node): Edit => ({
  start: node.getFullStart(),
  end: node.getEnd(),
  text: "",
});

/**
 * The generated component narrowed to one story, for the Code tab. Takes out the cva
 * import, the cva call, the variant props and their type, and the cva export; the
 * cn(variants({ … })) call becomes a cn() with the class lines in it. Each cva entry
 * comes formatted (see class-groups.ts), so the tool only picks three: base, the
 * story's variant and the chosen size. null when the file has no cva call to narrow.
 */
export function storyCodeOf(
  code: string,
  source: string,
  heights: Record<string, string>,
): NarrowedComponent | null {
  const file = ts.createSourceFile(
    `${source}.tsx`,
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const cva = findCva(file);
  if (!cva) return null;
  const strings = cvaStrings(file);
  const groups = new Set(
    [...strings.keys()].filter((k) => k !== "base").map((k) => k.split(".")[0]),
  );

  // cn(variants({ variant, size, className })): the call the class lines replace.
  const call = findAll(file, ts.isCallExpression).find(
    (c) =>
      c.expression.getText(file) === cva.name &&
      ts.isCallExpression(c.parent) &&
      c.arguments[0] !== undefined &&
      ts.isObjectLiteralExpression(c.arguments[0]),
  );
  const outer = call?.parent;
  const options = call?.arguments[0];
  if (!outer || !ts.isCallExpression(outer) || !options) return null;
  if (!ts.isObjectLiteralExpression(options)) return null;

  const lineStart = code.lastIndexOf("\n", outer.getStart()) + 1;
  const lineIndent = /^\s*/.exec(code.slice(lineStart))?.[0] ?? "";
  const indent = `${lineIndent}  `;
  // Props the call passes through, like className, go after the class lines.
  const passed = options.properties
    .map((p) => p.name?.getText(file))
    .filter((name): name is string => !!name && !groups.has(name));

  const edits: Edit[] = [
    removeStatement(cva.statement),
    {
      start: outer.getStart(),
      end: outer.getEnd(),
      text: `${outer.expression.getText(file)}(\n${SLOT}\n${passed.map((p) => `${indent}${p},\n`).join("")}${lineIndent})`,
    },
  ];
  for (const imp of file.statements.filter(ts.isImportDeclaration))
    if (
      imp.moduleSpecifier.getText(file).slice(1, -1) ===
      "class-variance-authority"
    )
      edits.push(removeStatement(imp));

  // The variant props: `variant = "default",` in the component's parameters, and
  // VariantProps<…> in their type.
  const component = ts.findAncestor(outer, ts.isFunctionLike);
  const params =
    component && "parameters" in component ? component.parameters : [];
  for (const pattern of params.flatMap((p) =>
    findAll(p, ts.isObjectBindingPattern),
  )) {
    pattern.elements.forEach((element, i) => {
      const next = pattern.elements[i + 1];
      if (next && groups.has(element.name.getText(file)))
        edits.push({
          start: element.getFullStart(),
          end: next.getFullStart(),
          text: "",
        });
    });
  }
  for (const type of params.flatMap((p) =>
    findAll(p, ts.isIntersectionTypeNode),
  )) {
    const kept = type.types.filter(
      (t) => !t.getText(file).startsWith("VariantProps<"),
    );
    if (kept.length < type.types.length)
      edits.push({
        start: type.getStart(),
        end: type.getEnd(),
        text: kept.map((t) => t.getText(file)).join(" & "),
      });
  }
  for (const specifier of findAll(file, ts.isExportSpecifier)) {
    if (specifier.name.text !== cva.name) continue;
    const list = specifier.parent.elements;
    const i = list.indexOf(specifier);
    const previous = list[i - 1];
    const next = list[i + 1];
    if (previous)
      edits.push({
        start: previous.getEnd(),
        end: specifier.getEnd(),
        text: "",
      });
    else if (next)
      edits.push({
        start: specifier.getStart(),
        end: next.getStart(),
        text: "",
      });
  }

  let narrowed = code;
  for (const edit of edits.sort((a, b) => b.start - a.start))
    narrowed =
      narrowed.slice(0, edit.start) + edit.text + narrowed.slice(edit.end);
  const [head = "", tail = ""] = narrowed.split(SLOT);
  const sections = Object.fromEntries(
    [...strings].map(([key, node]) => [
      key,
      formatSection(titleOf(key, source, heights), node.text, indent),
    ]),
  );
  return { head: head.trimStart(), tail, sections };
}
