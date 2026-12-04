import type { StoryHelper } from "@dsg/design-data";
import ts from "typescript";

/** Every identifier used inside a node. */
function namesIn(node: ts.Node): Set<string> {
  const names = new Set<string>();
  const visit = (n: ts.Node): void => {
    if (ts.isIdentifier(n)) names.add(n.text);
    ts.forEachChild(n, visit);
  };
  visit(node);
  return names;
}

/** The import lines a helper needs: the stories file's imports, cut to the names it uses. */
function importsFor(file: ts.SourceFile, used: Set<string>): string[] {
  const lines: string[] = [];
  for (const statement of file.statements) {
    if (!ts.isImportDeclaration(statement)) continue;
    const named = statement.importClause?.namedBindings;
    if (!named || !ts.isNamedImports(named)) continue;
    const kept = named.elements
      .filter((e) => used.has(e.name.text))
      .map((e) => e.getText(file));
    if (kept.length === 0) continue;
    const type = statement.importClause.isTypeOnly ? "type " : "";
    const from = statement.moduleSpecifier.getText(file);
    lines.push(`import ${type}{ ${kept.join(", ")} } from ${from}`);
  }
  return lines;
}

/**
 * The components a stories file defines for itself, like an inline icon: its
 * top-level, unexported functions with a capitalized name. Each comes with the
 * comment above it and the import lines it needs, so the Code tab can paste it
 * next to a story that uses it.
 */
export function storyHelpersIn(code: string): Record<string, StoryHelper> {
  const file = ts.createSourceFile(
    "stories.tsx",
    code,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TSX,
  );
  const helpers: Record<string, StoryHelper> = {};
  for (const statement of file.statements) {
    if (
      !ts.isFunctionDeclaration(statement) ||
      !statement.name ||
      !/^[A-Z]/.test(statement.name.text) ||
      statement.modifiers?.some((m) => m.kind === ts.SyntaxKind.ExportKeyword)
    )
      continue;
    helpers[statement.name.text] = {
      imports: importsFor(file, namesIn(statement)),
      code: statement.getFullText(file).trim(),
    };
  }
  return helpers;
}
