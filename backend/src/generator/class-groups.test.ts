import { describe, expect, it } from "vitest";
import { formatSection, groupClasses, modifiersOf } from "./class-groups.ts";

describe("modifiersOf", () => {
  // Colons inside brackets belong to the selector, not to the modifier list.
  it("splits on the colons outside brackets", () => {
    expect(modifiersOf("px-4")).toEqual([]);
    expect(modifiersOf("dark:hover:bg-x")).toEqual(["dark", "hover"]);
    expect(modifiersOf("[&_svg:not([class*='size-'])]:size-4")).toEqual([
      "[&_svg:not([class*='size-'])]",
    ]);
    expect(modifiersOf("active:not-aria-[haspopup]:translate-y-px")).toEqual([
      "active",
      "not-aria-[haspopup]",
    ]);
  });
});

describe("groupClasses", () => {
  // Classes that always apply come first, then each state in the order it appears.
  it("groups by state, keeping the order inside each group", () => {
    expect(
      groupClasses("hover:bg-a px-4 focus-visible:ring-3 h-9 hover:text-b"),
    ).toEqual([
      { state: null, when: null, classes: ["px-4", "h-9"] },
      { state: "Hover", when: null, classes: ["hover:bg-a", "hover:text-b"] },
      {
        state: "Keyboard focus",
        when: null,
        classes: ["focus-visible:ring-3"],
      },
    ]);
  });

  // A class with several modifiers goes where its most telling one says:
  // dark:aria-invalid sits with the other invalid classes, not under dark mode.
  it("files a class under its most telling modifier", () => {
    expect(
      groupClasses(
        "aria-invalid:ring-3 dark:aria-invalid:ring-x dark:bg-y has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2",
      ).map((g) => [g.state, g.when, g.classes.length]),
    ).toEqual([
      [
        "Invalid (aria-invalid), like a picker for a field with an error",
        "invalid",
        2,
      ],
      ["Dark mode", null, 1],
      ["With an icon at the start or end", "dataIcon", 2],
    ]);
  });

  // A modifier the rules don't know still gets a group, named after itself.
  it("names unknown states after their modifiers", () => {
    expect(groupClasses("group-hover:opacity-100")).toEqual([
      {
        state: "When group-hover",
        when: null,
        classes: ["group-hover:opacity-100"],
      },
    ]);
    expect(
      groupClasses("in-data-[slot=button-group]:rounded-md")[0]?.state,
    ).toBe("Inside a button group");
  });
});

describe("formatSection", () => {
  // The title over the always-on classes, then one part per state, as cn()
  // arguments. Each part says what markup it needs, so a story without an icon
  // can leave the icon classes out.
  it("writes commented, quoted parts with their conditions", () => {
    expect(
      formatSection(
        "Size lg: 40px high",
        "h-10 px-2 hover:px-3 [&_svg]:size-4",
        "  ",
      ),
    ).toEqual([
      { when: null, text: '  // Size lg: 40px high\n  "h-10 px-2",' },
      { when: null, text: '  // Hover\n  "hover:px-3",' },
      { when: "svg", text: '  // Icons inside it\n  "[&_svg]:size-4",' },
    ]);
  });

  // Long class lists wrap into several strings, none past the width.
  it("wraps long class lists", () => {
    const classes = Array.from({ length: 20 }, (_, i) => `class-${i}`).join(
      " ",
    );
    const lines = formatSection("Title", classes, "    ", 40)
      .map((part) => part.text)
      .join("\n")
      .split("\n");
    expect(lines.length).toBeGreaterThan(3);
    expect(lines.every((line) => line.length <= 40)).toBe(true);
    expect(lines.slice(1).join(" ")).toContain('"class-0 class-1');
  });
});
