// The open story as JSX, for the Code tab's button.tsx: the element the preview
// draws, written out with the current Controls, so the pasted file shows the same.
import type { StoryCondition } from "@dsg/design-data/types";
import { Fragment, isValidElement } from "react";

const WIDTH = 72;

function tagOf(type: unknown): string {
  if (type === Fragment) return "";
  if (typeof type === "string") return type;
  if (typeof type === "function") {
    const display = "displayName" in type ? type.displayName : undefined;
    return typeof display === "string" ? display : type.name || "Component";
  }
  return "Component";
}

function attribute(name: string, value: unknown): string {
  if (value === true) return name;
  if (typeof value === "string")
    return value.includes('"')
      ? `${name}={${JSON.stringify(value)}}`
      : `${name}="${value}"`;
  return `${name}={${JSON.stringify(value)}}`;
}

/** The JSX for a node, one string per line; function components go into `used`. */
function lines(
  node: unknown,
  dropped: Set<string>,
  used: Set<string>,
): string[] {
  if (node === null || node === undefined || typeof node === "boolean")
    return [];
  if (typeof node === "string" || typeof node === "number")
    return [String(node)];
  if (Array.isArray(node))
    return node.flatMap((child) => lines(child, dropped, used));
  if (!isValidElement<Record<string, unknown>>(node)) return [];

  const tag = tagOf(node.type);
  if (typeof node.type === "function") used.add(tag);
  const attrs = Object.entries(node.props)
    .filter(
      ([name, value]) =>
        name !== "children" &&
        !dropped.has(name) &&
        value !== undefined &&
        value !== null &&
        value !== false,
    )
    .map(([name, value]) => attribute(name, value));
  const children = lines(node.props.children, dropped, used);
  const open = [tag, ...attrs].join(" ");

  if (children.length === 0) return [`<${open} />`];
  const inline = `<${open}>${children.join("")}</${tag}>`;
  if (
    children.length === 1 &&
    !children[0]?.startsWith("<") &&
    inline.length <= WIDTH
  )
    return [inline];
  return [`<${open}>`, ...children.map((line) => `  ${line}`), `</${tag}>`];
}

/**
 * The story's element as JSX. Leaves out the props the narrowed component has
 * built in (`dropped`: variant, size) and the ones that change nothing (false,
 * undefined). `components`: the function components it uses besides the root.
 */
export function storySnippet(
  element: unknown,
  dropped: readonly string[],
): { code: string; components: string[] } {
  const used = new Set<string>();
  const code = lines(element, new Set(dropped), used).join("\n");
  const root = isValidElement(element) ? tagOf(element.type) : undefined;
  return { code, components: [...used].filter((name) => name !== root) };
}

/** How to tell, from the drawn markup, that a class group's condition holds. */
const CHECKS: [StoryCondition, (root: Element) => boolean][] = [
  ["svg", (root) => root.querySelector("svg") !== null],
  ["dataIcon", (root) => root.querySelector("[data-icon]") !== null],
  ["invalid", (root) => root.getAttribute("aria-invalid") === "true"],
  ["expanded", (root) => root.hasAttribute("aria-expanded")],
  ["group", (root) => root.closest('[data-slot="button-group"]') !== null],
];

/**
 * What the drawn story's markup has: an icon inside, aria-invalid… The Code tab
 * shows a story only the classes these make do anything. `root`: the story's
 * outermost element.
 */
export const storyConditions = (root: Element | null): StoryCondition[] =>
  root ? CHECKS.filter(([, check]) => check(root)).map(([name]) => name) : [];
