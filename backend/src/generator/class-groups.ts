// For the Code tab's story view: a cva class string split by the state each class
// applies in (hover, keyboard focus, disabled…), each group under a plain-words comment.

/** A class's modifiers (hover, [&_svg]…): the parts before the last colon outside brackets. */
export function modifiersOf(cls: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < cls.length; i++) {
    const char = cls[i];
    if (char === "[" || char === "(") depth++;
    else if (char === "]" || char === ")") depth--;
    else if (char === ":" && depth === 0) {
      parts.push(cls.slice(start, i));
      start = i + 1;
    }
  }
  return parts;
}

/** "in-data-[slot=button-group]" → "button group". */
const slotName = (modifier: string): string =>
  modifier.slice("in-data-[slot=".length, -1).replaceAll("-", " ");

/** What a modifier means; the first rule any of a class's modifiers matches wins. */
const STATES: {
  matches: (m: string) => boolean;
  label: (m: string) => string;
}[] = [
  {
    matches: (m) => m.startsWith("aria-invalid"),
    label: () => "Invalid, like a form field with an error",
  },
  { matches: (m) => m === "focus-visible", label: () => "Keyboard focus" },
  { matches: (m) => m === "disabled", label: () => "Disabled" },
  { matches: (m) => m === "active", label: () => "Pressed" },
  { matches: (m) => m === "hover", label: () => "Hover" },
  {
    matches: (m) => m === "aria-expanded",
    label: () => "While its menu is open",
  },
  {
    matches: (m) => m.startsWith("in-data-[slot="),
    label: (m) => `Inside a ${slotName(m)}`,
  },
  {
    matches: (m) => m.startsWith("has-data-[icon="),
    label: () => "With an icon at the start or end",
  },
  { matches: (m) => m.startsWith("[&_svg"), label: () => "Icons inside it" },
  { matches: (m) => m === "dark", label: () => "Dark mode" },
];

function stateOf(modifiers: string[]): string {
  for (const state of STATES) {
    const hit = modifiers.find(state.matches);
    if (hit !== undefined) return state.label(hit);
  }
  return `When ${modifiers.join(":")}`;
}

export interface ClassGroup {
  /** null for the classes that always apply. */
  state: string | null;
  classes: string[];
}

/**
 * The classes by state: the ones that always apply first, then each state in the
 * order it first appears. Order within a group is kept, and classes that could
 * override each other share their modifiers, so they always share a group: cn
 * resolves the regrouped list exactly as it resolves the original.
 */
export function groupClasses(classString: string): ClassGroup[] {
  const groups = new Map<string | null, string[]>([[null, []]]);
  for (const cls of classString.split(/\s+/).filter(Boolean)) {
    const modifiers = modifiersOf(cls);
    const state = modifiers.length === 0 ? null : stateOf(modifiers);
    const group = groups.get(state);
    if (group) group.push(cls);
    else groups.set(state, [cls]);
  }
  return [...groups]
    .filter(([, classes]) => classes.length > 0)
    .map(([state, classes]) => ({ state, classes }));
}

/** Classes packed into quoted strings, each line within `width` characters. */
function quotedLines(
  classes: string[],
  indent: string,
  width: number,
): string[] {
  const room = width - indent.length - 3; // the quotes and the comma
  const lines: string[] = [];
  let line = "";
  for (const cls of classes) {
    if (line && line.length + 1 + cls.length > room) {
      lines.push(line);
      line = cls;
    } else line = line ? `${line} ${cls}` : cls;
  }
  if (line) lines.push(line);
  return lines.map((l) => `${indent}${JSON.stringify(l)},`);
}

/**
 * One cva entry as commented lines for a cn() call: the title over the classes that
 * always apply, then a comment over each state's classes.
 */
export function formatSection(
  title: string,
  classString: string,
  indent: string,
  width = 100,
): string {
  const lines = [`${indent}// ${title}`];
  for (const { state, classes } of groupClasses(classString)) {
    if (state !== null) lines.push(`${indent}// ${state}`);
    lines.push(...quotedLines(classes, indent, width));
  }
  return lines.join("\n");
}
