import type { AddressInfo } from "node:net";
import type { Server } from "node:http";
import {
  defaultTokens,
  type ApiError,
  type ComponentSummary,
  type GenerateResponse,
  type TestRunResponse,
} from "@dsg/design-data";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { TemplateNotFoundError } from "../generator/generate.ts";
import { createApp } from "./app.ts";

let server: Server;
let base: string;

beforeAll(async () => {
  server = createApp().listen(0);
  await new Promise<void>((resolve) => server.once("listening", resolve));
  base = `http://localhost:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((resolve) => server.close(() => resolve())));

const post = (path: string, body: unknown) =>
  fetch(base + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });

describe("GET /api/components", () => {
  it("lists every component with its tier, marking which ones have a template", async () => {
    const res = await fetch(`${base}/api/components`);
    expect(res.status).toBe(200);
    const list = (await res.json()) as ComponentSummary[];
    expect(list).toHaveLength(64);
    expect(list.find((c) => c.label === "Button")).toMatchObject({
      source: "button",
      tier: "atoms",
      available: true,
      previewable: true,
      stories: [
        "Default",
        "Secondary",
        "Outline",
        "Ghost",
        "Destructive",
        "Link",
        "Icon",
        "With icon",
      ],
    });
    expect(list.find((c) => c.label === "Input")).toMatchObject({
      available: false,
      previewable: false,
      stories: [],
    });
    expect(list.find((c) => c.label === "Footer")).toMatchObject({
      source: null,
      available: false,
    });
  });
});

describe("POST /api/components/:source/generate", () => {
  it("generates Button with the default tokens when none are sent", async () => {
    const res = await post("/api/components/button/generate", {});
    expect(res.status).toBe(200);
    const body = (await res.json()) as GenerateResponse;
    // The stories only drive the preview: they're neither shown nor downloaded.
    expect(Object.keys(body.files).sort()).toEqual([
      "button.test.tsx",
      "button.tsx",
    ]);
    // The Code tab's one-story view of button.tsx.
    expect(body.storyCode?.sections["variant.outline"]?.[0]?.text).toContain(
      "bg-button-outline-bg",
    );
    expect(body.files["button.tsx"]).toContain('from "@/lib/utils"');
    expect(body.warnings.map((w) => w.reason)).toEqual([
      "arbitrary",
      "arbitrary",
    ]);
  });

  it("leaves the shared files and the stories out", async () => {
    const res = await post("/api/components/button/generate", {});
    const body: unknown = await res.json();
    expect(Object.keys(body as object).sort()).toEqual([
      "files",
      "source",
      "storyCode",
      "warnings",
    ]);
  });

  it("404s for components without a template", async () => {
    expect((await post("/api/components/input/generate", {})).status).toBe(404);
  });

  it("404s instead of reading outside the templates dir", async () => {
    const res = await post(
      `/api/components/${encodeURIComponent("../../package")}/generate`,
      {},
    );
    expect(res.status).toBe(404);
    expect(((await res.json()) as ApiError).error).toMatch(
      /Invalid component name/,
    );
  });

  it("400s for a body that is not a token file", async () => {
    expect(
      (
        await post("/api/components/button/generate", {
          tokens: { hello: "world" },
        })
      ).status,
    ).toBe(400);
  });

  it("422s with the reason when tokens do not resolve", async () => {
    const tokens = structuredClone(defaultTokens);
    delete (tokens.modes.light.color as Record<string, unknown>).surface;
    const res = await post("/api/components/button/generate", { tokens });
    expect(res.status).toBe(422);
    expect(((await res.json()) as ApiError).detail).toMatch(
      /color\.surface\.default/,
    );
  });

  it("answers malformed JSON with a JSON 400, not an HTML page", async () => {
    const res = await fetch(`${base}/api/components/button/generate`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: "{ not json",
    });
    expect(res.status).toBe(400);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
  });
});

describe("POST /api/components/:source/preview", () => {
  it("returns one self-contained HTML document", async () => {
    const res = await post("/api/components/button/preview", {});
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toMatch(/text\/html/);
    const html = await res.text();
    expect(html).toMatch(/^<!doctype html>/);
    expect(html).toContain("<title>Button preview</title>");
  });

  it("uses the same error contract as generate", async () => {
    expect((await post("/api/components/input/preview", {})).status).toBe(404);
    expect(
      (await post("/api/components/button/preview", { tokens: { a: 1 } }))
        .status,
    ).toBe(400);
    const tokens = structuredClone(defaultTokens);
    delete (tokens.modes.light.color as Record<string, unknown>).surface;
    const res = await post("/api/components/button/preview", { tokens });
    expect(res.status).toBe(422);
    expect(res.headers.get("content-type")).toMatch(/application\/json/);
  });
});

describe("POST /api/components/:source/test", () => {
  // A stub runner: a real run spawns Vitest, which would regenerate the
  // .generated/ folder this test run is using.
  const run: TestRunResponse = {
    file: "button.test.tsx",
    tests: [
      {
        path: ["Button", "renders"],
        status: "passed",
        durationMs: 3,
        failure: null,
      },
    ],
    error: null,
    durationMs: 40,
  };
  let stubServer: Server;
  let stubBase: string;
  beforeAll(async () => {
    const app = createApp({
      runTests: async (source) => {
        if (source !== "button")
          throw new TemplateNotFoundError(`No predefined test for "${source}"`);
        return run;
      },
    });
    stubServer = app.listen(0);
    await new Promise<void>((resolve) => stubServer.once("listening", resolve));
    stubBase = `http://localhost:${(stubServer.address() as AddressInfo).port}`;
  });
  afterAll(
    () => new Promise<void>((resolve) => stubServer.close(() => resolve())),
  );

  // The run's results come back as they are; the tool turns them into terminal lines.
  it("returns the run's results", async () => {
    const res = await fetch(`${stubBase}/api/components/button/test`, {
      method: "POST",
    });
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual(run);
  });

  // A component without a predefined test is a 404, like a missing template.
  it("answers 404 without a predefined test", async () => {
    const res = await fetch(`${stubBase}/api/components/badge/test`, {
      method: "POST",
    });
    expect(res.status).toBe(404);
    expect(((await res.json()) as ApiError).error).toContain("badge");
  });
});
