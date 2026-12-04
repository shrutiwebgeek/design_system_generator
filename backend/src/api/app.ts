import express, {
  type ErrorRequestHandler,
  type RequestHandler,
  type Response,
} from "express";
import {
  componentList,
  defaultTokens,
  mapping,
  type ApiError,
  type ComponentSummary,
  type GenerateRequest,
  type GenerateResponse,
  type TestRunResponse,
  type Tier,
  type TokenFile,
} from "@dsg/design-data";
import {
  generateComponent,
  hasTemplate,
  readStoryNames,
  TemplateNotFoundError,
} from "../generator/generate.ts";
import {
  buildPreview,
  NoStoriesError,
  PreviewBuildError,
} from "../preview/build-preview.ts";
import { runComponentTests } from "../test-runner/run-tests.ts";

/** Shallow shape check. Deep validation (aliases, mode parity, contrast) is the token validator's job. */
function isTokenFile(value: unknown): value is TokenFile {
  if (typeof value !== "object" || value === null) return false;
  const v = value as Record<string, unknown>;
  const meta = v.meta as Record<string, unknown> | undefined;
  return (
    typeof meta === "object" &&
    meta !== null &&
    typeof meta.defaultMode === "string" &&
    typeof v.primitive === "object" &&
    v.primitive !== null &&
    typeof v.modes === "object" &&
    v.modes !== null &&
    meta.defaultMode in (v.modes as object)
  );
}

/** The request's tokens, the defaults when omitted, or null after answering 400. */
function tokensFrom(reqBody: unknown, res: Response): TokenFile | null {
  const body = (reqBody ?? {}) as GenerateRequest;
  if (body.tokens === undefined) return defaultTokens;
  if (isTokenFile(body.tokens)) return body.tokens;
  res.status(400).json({
    error: "Invalid token file",
    detail:
      "Expected meta.defaultMode, primitive and modes, with defaultMode present in modes.",
  } satisfies ApiError);
  return null;
}

function sendGenerationError(res: Response, err: unknown): void {
  if (err instanceof TemplateNotFoundError || err instanceof NoStoriesError) {
    res.status(404).json({ error: err.message } satisfies ApiError);
  } else if (err instanceof PreviewBuildError) {
    // Generated code that doesn't bundle is our bug, not the caller's.
    res.status(500).json({
      error: "Preview build failed",
      detail: err.message,
    } satisfies ApiError);
  } else {
    // Token resolution errors (missing path, alias cycle, bad px value) are the caller's to fix.
    res.status(422).json({
      error: "Tokens could not be resolved",
      detail: (err as Error).message,
    } satisfies ApiError);
  }
}

/** Aliases share a source (Modal → dialog); the first entry is the canonical label. */
function labelFor(source: string): string {
  for (const entries of Object.values(componentList)) {
    const entry = entries.find((e) => e.source === source);
    if (entry) return entry.label;
  }
  return source;
}

/** A POST route on one component: reads its tokens and answers generation errors. */
const componentRoute =
  (
    handle: (source: string, tokens: TokenFile, res: Response) => Promise<void>,
  ): RequestHandler<{ source: string }> =>
  async (req, res) => {
    const tokens = tokensFrom(req.body, res);
    if (!tokens) return;
    try {
      await handle(req.params.source, tokens, res);
    } catch (err) {
      sendGenerationError(res, err);
    }
  };

interface AppOptions {
  /** Runs a component's predefined test; tests pass a stub (a real run spawns Vitest). */
  runTests?: (source: string) => Promise<TestRunResponse>;
}

export function createApp({ runTests = runComponentTests }: AppOptions = {}) {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.get("/api/components", async (_req, res) => {
    const tiers = Object.keys(componentList) as Tier[];
    const summaries: ComponentSummary[] = [];
    for (const tier of tiers) {
      for (const entry of componentList[tier]) {
        const { source } = entry;
        const stories = source === null ? [] : await readStoryNames(source);
        summaries.push({
          ...entry,
          tier,
          available: source !== null && (await hasTemplate(source)),
          previewable: stories.length > 0,
          stories,
        });
      }
    }
    res.json(summaries);
  });

  app.post(
    "/api/components/:source/generate",
    componentRoute(async (source, tokens, res) => {
      const { files, storyCode, warnings } = await generateComponent(
        source,
        tokens,
        mapping,
      );
      // Picked by name: the generated object also has `shared` and `stories`, which
      // would fit this type and go out with it. Neither is for the tool to show.
      res.json({
        source,
        files,
        storyCode,
        warnings,
      } satisfies GenerateResponse);
    }),
  );

  app.post(
    "/api/components/:source/preview",
    componentRoute(async (source, tokens, res) => {
      // Built before res.type(): a failed build must answer JSON, not HTML.
      const html = await buildPreview(
        source,
        tokens,
        mapping,
        labelFor(source),
      );
      res.type("html").send(html);
    }),
  );

  // The Code tab's Run tests button. No tokens: the tests check behaviour, not classes.
  app.post<{ source: string }>(
    "/api/components/:source/test",
    async (req, res) => {
      try {
        res.json((await runTests(req.params.source)) satisfies TestRunResponse);
      } catch (err) {
        if (err instanceof TemplateNotFoundError)
          res.status(404).json({ error: err.message } satisfies ApiError);
        else
          res.status(500).json({
            error: "The tests couldn't run",
            detail: err instanceof Error ? err.message : String(err),
          } satisfies ApiError);
      }
    },
  );

  // Malformed JSON bodies and anything unexpected end up here instead of an HTML stack trace.
  const onError: ErrorRequestHandler = (err, _req, res, _next) => {
    const status = typeof err?.status === "number" ? err.status : 500;
    res.status(status).json({
      error: status === 500 ? "Internal error" : String(err.message),
    } satisfies ApiError);
  };
  app.use(onError);

  return app;
}
