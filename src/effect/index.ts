import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { watch as changes, WatchError } from "../watch.js";
import { waitForResult, type ResultOptions, ResultError } from "../results.js";
import { verifyWebhook as verify, WebhookError } from "../webhooks.js";
import { Job } from "./schemas/api/jobs.js";
import { WebhookEvent } from "./schemas/webhooks.js";
import { apiOrigin } from "../storage.js";
import type { Options } from "../index.js";
export { ResultError, SubmissionError, WatchError, WebhookError };
import { Effect, Stream, Option, Result, Schema } from "effect";
import {
  SubmissionError,
  prepare,
  submitFile,
  type FileJob,
  UploadError,
} from "../submission.js";
import { HttpApiClient } from "effect/http-api";
import { Api } from "./schemas/api/index.js";
export { Api, type FileJob, UploadError };
export * from "./schemas/errors.js";
export * from "./schemas/ids.js";
export * from "./schemas/jobs.js";
export * from "./schemas/results.js";
export * from "./schemas/events.js";
export * from "./schemas/realtime.js";
export * from "./schemas/webhooks.js";
export * from "./schemas/access.js";
export * from "./schemas/billing.js";
export * from "./schemas/key-scopes.js";
export * from "./schemas/lists.js";
export * from "./schemas/pages.js";

export * from "./schemas/api/api-keys.js";
export * from "./schemas/api/audit.js";
export * from "./schemas/api/billing.js";
export * from "./schemas/api/common.js";
export * from "./schemas/api/credits.js";
export * from "./schemas/api/jobs.js";
export * from "./schemas/api/me.js";
export * from "./schemas/api/members.js";
export * from "./schemas/api/organisation.js";
export * from "./schemas/api/projects.js";
export * from "./schemas/api/realtime.js";
export * from "./schemas/api/roles.js";
export * from "./schemas/api/search.js";
export * from "./schemas/api/webhooks.js";

type ApiClient = HttpApiClient.ForApi<typeof Api>;

/** One logical submission keeps its key across repeated execution of the Effect. */
function submit(api: ApiClient, options: FileJob) {
  let prepared: ReturnType<typeof prepare> | undefined;
  return Effect.gen(function* () {
    const submission = yield* Effect.try({
      try: () => (prepared ??= prepare(options)),
      catch: (cause) =>
        cause instanceof TypeError || cause instanceof RangeError
          ? cause
          : new TypeError("Invalid job input"),
    });
    const { payload } = submission;
    yield* api.jobs
      .hint({ payload: { kind: payload.kind, project_id: payload.project_id } })
      .pipe(
        Effect.timeout("2 seconds"),
        Effect.ignore,
        Effect.forkChild({ startImmediately: true }),
      );
    const created = yield* api.jobs.create({ payload }).pipe(
      Effect.catchIf(
        (cause) =>
          !("status" in cause) ||
          typeof cause.status !== "number" ||
          cause.status >= 500,
        (cause) =>
          Effect.fail(new SubmissionError(payload.idempotency_key, cause)),
      ),
    );
    yield* Effect.tryPromise({
      try: (signal) => submitFile(created, submission, signal),
      catch: (cause) =>
        cause instanceof UploadError
          ? cause
          : new UploadError(created.job.id, cause, payload.idempotency_key),
    });
    return created.job;
  });
}

/** A stream makes the next request only when its consumer needs another page. */
function pages<Q extends { limit: number; cursor?: string }, A, E>(
  list: (arg: {
    query: Q;
  }) => Effect.Effect<{ items: readonly A[]; next_cursor: string | null }, E>,
) {
  return (options: Partial<Q> = {}) =>
    Stream.paginate(options.cursor, (cursor) => {
      const query = {
        limit: 50,
        ...options,
        ...(cursor === undefined ? {} : { cursor }),
      } as Q;
      return list({ query }).pipe(
        Effect.map(
          (page) =>
            [page.items, Option.fromNullishOr(page.next_cursor)] as const,
        ),
      );
    });
}

/** Run one decoded HTTP call within the lifetime of the enclosing SDK operation. */
async function run<A, E>(effect: Effect.Effect<A, E>, signal: AbortSignal) {
  const r = await Effect.runPromise(Effect.result(effect), { signal });
  if (Result.isFailure(r)) throw r.failure;
  return r.success;
}

/** Authenticate first, then decode timestamps into the Effect representation. */
export const verifyWebhook = (...args: Parameters<typeof verify>) =>
  Effect.tryPromise({
    try: () => verify(...args),
    catch: () => new WebhookError(),
  }).pipe(
    Effect.flatMap(({ id, event }) =>
      Schema.decodeUnknownEffect(WebhookEvent)(event).pipe(
        Effect.map((event) => ({ id, event })),
      ),
    ),
  );

/** Keep the native response modes for every existing operation. */
function helpers(api: ApiClient, realtimeUrl?: string) {
  const raw = api.jobs.create;
  const create = (options: Parameters<typeof raw>[0] | FileJob) =>
    "file" in options || "texts" in options
      ? submit(api, options)
      : raw(options);
  const get = (input: string | Parameters<typeof api.jobs.get>[0]) =>
    typeof input === "string" ? readJob(api, input) : api.jobs.get(input);
  /** Scope the socket to the stream, including consumer interruption. */
  function watch(id: string) {
    return Stream.unwrap(
      Effect.gen(function* () {
        const controller = yield* Effect.acquireRelease(
          Effect.sync(() => new AbortController()),
          (c) => Effect.sync(() => c.abort()),
        );
        const updates = changes(
          id,
          realtimeUrl,
          (s) => run(api.realtime.create_ticket(), s),
          (s) => run(api.jobs.get({ params: { job_id: id } }), s),
          controller.signal,
        );
        return Stream.fromAsyncIterable(updates, (e) =>
          e instanceof WatchError
            ? e
            : new WatchError("Could not follow the job"),
        );
      }),
    );
  }
  /** Share result decoding, retry limits and file validation with the Promise client. */
  function result(
    id: string,
    options: Omit<ResultOptions<typeof Job.Type>, "signal"> = {},
  ) {
    return Effect.tryPromise({
      try: (signal) =>
        waitForResult(
          id,
          (s) => run(api.jobs.get({ params: { job_id: id } }), s),
          (output, s) =>
            run(
              api.jobs.get_result({
                params: { job_id: id },
                query: { output },
              }),
              s,
            ).then((response) => response.headers),
          { ...options, signal },
        ),
      catch: (e) =>
        e instanceof ResultError
          ? e
          : new ResultError(id, "Could not read job results"),
    });
  }
  return {
    jobs: {
      create: create as typeof raw &
        ((options: FileJob) => ReturnType<typeof submit>),
      get: get as typeof api.jobs.get &
        ((id: string) => ReturnType<typeof readJob>),
      result,
      watch,
      iterate: pages(api.jobs.list<"decoded-only">),
    },
    projects: { iterate: pages(api.projects.list<"decoded-only">) },
    members: { iterate: pages(api.members.list<"decoded-only">) },
    api_keys: { iterate: pages(api.api_keys.list<"decoded-only">) },
    audit: { iterate: pages(api.audit.list<"decoded-only">) },
    credits: {
      iterate_entries: pages(api.credits.list_entries<"decoded-only">),
      iterate_usage: pages(api.credits.list_usage<"decoded-only">),
    },
  };
}
/** Infer the ordinary decoded return without losing alternate response modes. */
const readJob = (api: ApiClient, id: string) =>
  api.jobs.get({ params: { job_id: id } });
export type Client = ApiClient & ReturnType<typeof helpers>;
/** Overlay helpers on copies so each closure keeps the unmodified HTTP methods. */
function withSubmission(api: ApiClient, url?: string): Client {
  const enhanced = { ...api };
  const extra = helpers(api, url);
  for (const group of Object.keys(extra) as Array<keyof typeof extra>) {
    Object.assign(enhanced, { [group]: { ...api[group], ...extra[group] } });
  }
  return enhanced as Client;
}
/** Build the Effect-native client with a custom HTTP layer. */
export const makeClient = (
  options: NonNullable<Parameters<typeof HttpApiClient.make>[1]> & {
    realtimeUrl?: string;
  } = {},
) =>
  HttpApiClient.make(Api, {
    ...options,
    transformClient: (client) => {
      // Read the signed location and producing run before any request to storage.
      const transport = client.pipe(
        HttpClient.transform((response, request) =>
          request.url.endsWith("/result")
            ? Effect.flatMap(
                Effect.serviceOption(FetchHttpClient.RequestInit),
                (init) =>
                  Effect.provideService(response, FetchHttpClient.RequestInit, {
                    ...Option.getOrUndefined(init),
                    redirect: "manual",
                  }),
              )
            : response,
        ),
      );
      return options?.transformClient?.(transport) ?? transport;
    },
  }).pipe(Effect.map((api) => withSubmission(api, options.realtimeUrl)));

/** Short server-side setup with the platform fetch layer. */
export function createClient({
  baseUrl,
  token,
  realtimeUrl,
}: Omit<Options, "fetch">) {
  const origin = apiOrigin(baseUrl, token);
  return makeClient({
    baseUrl: origin.origin,
    realtimeUrl,
    transformClient: (client) =>
      client.pipe(
        HttpClient.mapRequest((request) =>
          HttpClientRequest.bearerToken(request, token),
        ),
        HttpClient.transformResponse((response) =>
          Effect.provideService(response, FetchHttpClient.RequestInit, {
            credentials: "omit",
            redirect: "error",
          }),
        ),
      ),
  }).pipe(Effect.provide(FetchHttpClient.layer));
}
import { operations } from "./operations.js";
import {
  configuration,
  ocrInput,
  embedInput,
  searchInput,
  type FelixOptions,
  type OcrOptions,
  type SearchOptions,
  type SubmitOptions,
} from "../config.js";
export { progress } from "../results.js";
import { download as streamFile } from "../results.js";
/** Stream one signed download, cancelling the reader when the consumer stops. */
export const download = (...args: Parameters<typeof streamFile>) =>
  Stream.unwrap(
    Effect.tryPromise((signal) =>
      streamFile(
        args[0],
        args[1],
        args[2] ? AbortSignal.any([args[2], signal]) : signal,
      ),
    ).pipe(
      Effect.map((body) =>
        Stream.fromReadableStream({
          evaluate: () => body,
          onError: (error) => error,
        }),
      ),
    ),
  );
export type { FelixOptions, OcrOptions, SubmitOptions, SearchOptions };

/** Bind a decoded client without sharing mutable project selection. */
type Scoped = ReturnType<typeof bindings> & { project(id: string): Scoped };
/** Construct the reusable project selector without changing the request environment. */
function scoped(raw: Client, projectId?: string): Scoped {
  return {
    ...bindings(raw, projectId),
    project: (id: string) => scoped(raw, id),
  };
}
/** Add high-level calls to each bound project. */
function bindings(raw: Client, projectId?: string) {
  return {
    ...operations(raw, projectId),
    raw,
    /** Read the calling key's current grants. */
    access: () => raw.api_keys.access(),
    /** Keep one idempotency key across repeated executions of this effect. */
    ocr(file: Blob | string, options: Omit<OcrOptions, "signal">) {
      const key = options?.idempotencyKey ?? crypto.randomUUID();
      return Effect.tryPromise(() =>
        ocrInput(file, { ...options, idempotencyKey: key }),
      ).pipe(
        Effect.flatMap((input) => raw.jobs.create(input)),
        Effect.map((job) => job.id),
      );
    },
    /** Submit ordered texts or an embedding file. */
    embed(
      text: string | readonly string[] | Blob,
      options: Omit<SubmitOptions, "signal">,
    ) {
      const key = options?.idempotencyKey ?? crypto.randomUUID();
      return Effect.try(() =>
        embedInput(text, { ...options, idempotencyKey: key }),
      ).pipe(
        Effect.flatMap((input) => raw.jobs.create(input)),
        Effect.map((job) => job.id),
      );
    },
    /** Index a completed OCR job explicitly. */
    index(jobId: string, options: { idempotencyKey?: string } = {}) {
      return raw.jobs
        .index({
          params: { job_id: jobId },
          payload: {
            idempotency_key: options.idempotencyKey ?? crypto.randomUUID(),
          },
        })
        .pipe(Effect.map((value) => value.id));
    },
    /** Search published documents inside the selected project. */
    search(query: string, options: SearchOptions = {}) {
      return Effect.try(() => searchInput(query, options, projectId)).pipe(
        Effect.flatMap((payload) => raw.search.search({ payload })),
      );
    },
  };
}
/** Resolve environment configuration and create an Effect-native project client. */
export function createFelix(options: Omit<FelixOptions, "fetch"> = {}) {
  return Effect.try(() => configuration(options)).pipe(
    Effect.flatMap((config) =>
      createClient({ ...config, token: config.apiKey }).pipe(
        Effect.map((api) => scoped(api, config.projectId)),
      ),
    ),
  );
}
