import { describe, expect, it } from "vitest";
import { storyHelpersIn } from "./story-helpers.ts";

const stories = `
import type { ComponentProps, ReactNode, SVGProps } from "react";
import { Button } from "./button";

// Inline icon so the stories don't depend on an icon library.
function PlusIcon(props: SVGProps<SVGSVGElement>) {
  return <svg {...props} />;
}

function lowercaseHelper() {}

export function Exported() {
  return <Button />;
}

export const stories = [];
`;

describe("storyHelpersIn", () => {
  // The inline icon comes with its comment and only the import it uses (SVGProps),
  // so pasting it next to a story compiles.
  it("returns each helper with its comment and the imports it uses", () => {
    expect(storyHelpersIn(stories)).toEqual({
      PlusIcon: {
        imports: ['import type { SVGProps } from "react"'],
        code: [
          "// Inline icon so the stories don't depend on an icon library.",
          "function PlusIcon(props: SVGProps<SVGSVGElement>) {",
          "  return <svg {...props} />;",
          "}",
        ].join("\n"),
      },
    });
  });

  // Exports belong to the stories file's own contract, and lowercase functions
  // aren't components: neither is a helper.
  it("skips exported and lowercase functions", () => {
    const names = Object.keys(storyHelpersIn(stories));
    expect(names).not.toContain("Exported");
    expect(names).not.toContain("lowercaseHelper");
  });
});
