// The Code tab's button.tsx for one story: the component narrowed to the story's
// variant and size, the helpers the story uses, and the story itself, as one file
// that works when pasted into a project set up with the download.
import type { StoryCode, StoryCondition, StoryPart } from "./types.ts";

export interface StoryFileOptions {
  code: StoryCode;
  /** The file name, e.g. "button.tsx". */
  name: string;
  story: string;
  variant: string;
  size: string;
  /** The story's JSX from the preview; null until it has drawn this story. */
  snippet: {
    story: string;
    code: string;
    components: string[];
    conditions: StoryCondition[];
  } | null;
}

/** "With icon" → "WithIconStory". */
function storyFunctionName(story: string): string {
  const words = story.split(/[^A-Za-z0-9]+/).filter(Boolean);
  const name = words
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join("");
  return /^[A-Z]/.test(name) ? `${name}Story` : `Story${name}`;
}

/** Adds import lines after the head's own imports, skipping ones it already has. */
function withImports(head: string, imports: string[]): string {
  const lines = head.split("\n");
  const last = lines.reduce(
    (at, line, i) => (line.startsWith("import ") ? i : at),
    -1,
  );
  const added = [...new Set(imports)].filter((line) => !lines.includes(line));
  lines.splice(last + 1, 0, ...added);
  return lines.join("\n");
}

/** The story as a default export: one line if it fits, else a return ( … ). */
function storyExport(story: string, jsx: string): string {
  const lines = jsx.split("\n");
  const body =
    lines.length === 1
      ? [`  return ${lines[0]}`]
      : ["  return (", ...lines.map((line) => `    ${line}`), "  )"];
  return [
    "// The story: what the preview shows, with the text and settings from Controls.",
    `export default function ${storyFunctionName(story)}() {`,
    ...body,
    "}",
  ].join("\n");
}

/**
 * button.tsx for the open story. Every button's classes, the story's variant and
 * size, then the story (with any helper it uses, like an inline icon) once the
 * preview has drawn it. Classes that need markup the story doesn't have (an icon,
 * aria-invalid…) are left out; until the story is drawn, everything shows. null
 * when the code has no section for that variant or size.
 */
export function storyFile({
  code,
  name,
  story,
  variant,
  size,
  snippet,
}: StoryFileOptions): string | null {
  const sections = ["base", `variant.${variant}`, `size.${size}`].map(
    (key) => code.sections[key],
  );
  if (sections.some((s) => s === undefined)) return null;

  const drawn = snippet?.story === story ? snippet : null;
  const applies = ({ when }: StoryPart) =>
    when === null || !drawn || drawn.conditions.includes(when);
  const texts = sections.map((parts = []) =>
    parts
      .filter(applies)
      .map((part) => part.text)
      .join("\n"),
  );
  const helpers = (drawn?.components ?? []).flatMap(
    (c) => code.helpers[c] ?? [],
  );
  const header = [
    `// The "${story}" story, as per the parameters selected in the control panel. Just download the bundle (button.tsx, theme.css, lib/utils.ts)`,
    "// to run it in your project.",
    `// Downloaded ${name} file would have all the variants and sizes in one file.`,
    "",
  ].join("\n");
  const component =
    withImports(
      code.head,
      helpers.flatMap((h) => h.imports),
    ) +
    texts.join("\n\n") +
    code.tail;
  const extras = [
    ...helpers.map((h) => h.code),
    ...(drawn ? [storyExport(story, drawn.code)] : []),
  ];
  return [header + component.trimEnd(), ...extras].join("\n\n") + "\n";
}
