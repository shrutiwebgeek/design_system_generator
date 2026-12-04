// For the Code tab's story view: a cva class string split by the state each class
// applies in (hover, keyboard focus, disabled…), each group under a plain-words comment.
import type { StoryCondition, StoryPart } from "@dsg/design-data";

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

/**
 * What a modifier means, and the markup a story needs before its classes do
 * anything (`when`; null for hover, focus and the like, which can happen to any
 * button). The first rule any of a class's modifiers matches wins.
 */
const STATES: {
  matches: (m: string) => boolean;
  label: (m: string) => string;
  when: StoryCondition | null;
}[] = [
  {
    matches: (m) => m.startsWith("aria-invalid"),
    label: () =>
      "Invalid (aria-invalid), like a picker for a field with an error",
    when: "invalid",
  },
  {
    matches: (m) => m === "focus-visible",
    label: () => "Keyboard focus",
    when: null,
  },
  { matches: (m) => m === "disabled", label: () => "Disabled", when: null },
  { matches: (m) => m === "active", label: () => "Pressed", when: null },
  { matches: (m) => m === "hover", label: () => "Hover", when: null },
  {
    matches: (m) => m === "aria-expanded",
    label: () => "While its menu is open (aria-expanded)",
    when: "expanded",
  },
  {
    matches: (m) => m.startsWith("in-data-[slot="),
    label: (m) => `Inside a ${slotName(m)}`,
    when: "group",
  },
  {
    matches: (m) => m.startsWith("has-data-[icon="),
    label: () => "With an icon at the start or end",
    when: "dataIcon",
  },
  {
    matches: (m) => m.startsWith("[&_svg"),
    label: () => "Icons inside it",
    when: "svg",
  },
  { matches: (m) => m === "dark", label: () => "Dark mode", when: null },
];

export interface ClassGroup {
  /** null for the classes that always apply. */
  state: string | null;
  /** The markup a story needs for these classes to do anything; null: none. */
  when: StoryCondition | null;
  classes: string[];
}

function stateOf(modifiers: string[]): Omit<ClassGroup, "classes"> {
  for (const state of STATES) {
    const hit = modifiers.find(state.matches);
    if (hit !== undefined) return { state: state.label(hit), when: state.when };
  }
  return { state: `When ${modifiers.join(":")}`, when: null };
}

/**
 * The classes by state: the ones that always apply first, then each state in the
 * order it first appears. Order within a group is kept, and classes that could
 * override each other share their modifiers, so they always share a group: cn
 * resolves the regrouped list exactly as it resolves the original.
 */
export function groupClasses(classString: string): ClassGroup[] {
  const groups = new Map<string | null, ClassGroup>([
    [null, { state: null, when: null, classes: [] }],
  ]);
  for (const cls of classString.split(/\s+/).filter(Boolean)) {
    const modifiers = modifiersOf(cls);
    const state =
      modifiers.length === 0 ? { state: null, when: null } : stateOf(modifiers);
    const group = groups.get(state.state);
    if (group) group.classes.push(cls);
    else groups.set(state.state, { ...state, classes: [cls] });
  }
  return [...groups.values()].filter((g) => g.classes.length > 0);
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
 * always apply, then each state's classes under a comment. One part per group, so
 * the Code tab can leave out the ones the open story's markup never triggers.
 */
export function formatSection(
  title: string,
  classString: string,
  indent: string,
  width = 100,
): StoryPart[] {
  const head = [`${indent}// ${title}`];
  const parts: StoryPart[] = [];
  for (const { state, when, classes } of groupClasses(classString)) {
    const lines = quotedLines(classes, indent, width);
    if (state === null) head.push(...lines);
    else
      parts.push({ when, text: [`${indent}// ${state}`, ...lines].join("\n") });
  }
  return [{ when: null, text: head.join("\n") }, ...parts];
}
