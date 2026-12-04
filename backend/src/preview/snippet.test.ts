import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { storySnippet } from "../../preview/snippet.ts";

// Stand-ins: the snippet reads element types, names and props; it never renders.
function Button(props: Record<string, unknown>): ReactNode {
  return createElement("button", props);
}
function PlusIcon(props: Record<string, unknown>): ReactNode {
  return createElement("svg", props);
}
const DROPPED = ["variant", "size"];

describe("storySnippet", () => {
  // variant and size are built into the narrowed component, and false changes
  // nothing, so all three are left out; the text stays inline.
  it("leaves out built-in props and false", () => {
    const element = createElement(
      Button,
      { variant: "outline", size: "lg", disabled: false },
      "Save",
    );
    expect(storySnippet(element, DROPPED)).toEqual({
      code: "<Button>Save</Button>",
      components: [],
    });
  });

  // true is written the way you'd type it: a bare attribute.
  it("writes true as a bare attribute", () => {
    const element = createElement(Button, { disabled: true }, "Save");
    expect(storySnippet(element, DROPPED).code).toBe(
      "<Button disabled>Save</Button>",
    );
  });

  // A nested component goes on its own line and is reported, so the Code tab can
  // paste its definition next to the story.
  it("puts nested elements on their own lines and lists their components", () => {
    const element = createElement(
      Button,
      { size: "icon", "aria-label": "Add" },
      createElement(PlusIcon, { "data-icon": "inline-start" }),
      "New file",
    );
    expect(storySnippet(element, DROPPED)).toEqual({
      code: [
        '<Button aria-label="Add">',
        '  <PlusIcon data-icon="inline-start" />',
        "  New file",
        "</Button>",
      ].join("\n"),
      components: ["PlusIcon"],
    });
  });

  // Text with a double quote can't sit inside "…", so it becomes a JS string.
  it("escapes values that contain quotes", () => {
    const element = createElement(Button, { title: 'Say "hi"' }, "Go");
    expect(storySnippet(element, DROPPED).code).toBe(
      '<Button title={"Say \\"hi\\""}>Go</Button>',
    );
  });
});
