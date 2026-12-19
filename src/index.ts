import { paginate, type Iterators } from "./pagination.js";
import {
  waitForResult,
  type ResultOptions,
  type JobResult,
} from "./results.js";
import { watch } from "./watch.js";
export { verifyWebhook, WebhookError } from "./webhooks.js";
export { WatchError } from "./watch.js";
export { ResultError, type JobResult, type ResultOptions } from "./results.js";
import {
  routes,
  resultHeaders,
  type Client as ApiClient,
  type Job,
} from "./generated.js";
import {
  SubmissionError,
  prepare,
  submitFile,
  type FileJob,
} from "./submission.js";
import { FelixError, apiOrigin } from "./storage.js";
export { FelixError, upload } from "./storage.js";
export { type FileJob, UploadError, SubmissionError } from "./submission.js";
export type * from "./generated.js";

export interface Options {
  readonly baseUrl: string;
  readonly token: string;
  readonly realtimeUrl?: string;
  readonly fetch?: typeof globalThis.fetch;
}

/** A file call returns the submitted job. A payload call keeps its signed upload form. */
export type Client = ApiClient &
  Iterators & {
    jobs: {
      /** Read current status once. */
      get(id: string): Promise<Job>;
      /** Wait for completion and return the files for this run. */
      result(id: string, options?: ResultOptions): Promise<JobResult>;
      /** Follow status changes using a signed-in user's WebSocket ticket. */
      watch(
        id: string,
        options?: { signal?: AbortSignal },
      ): AsyncIterableIterator<Job>;
      create(options: FileJob & { signal?: AbortSignal }): Promise<Job>;
    };
  };

/** Bind a bearer token to a fixed HTTPS origin. Raw requests neither redirect nor retry. */
export function createClient({
  baseUrl,
  token,
  realtimeUrl,
  fetch: send = globalThis.fetch,
}: Options): Client {
  const base = apiOrigin(baseUrl, token);
  const groups: Record<string, Record<string, unknown>> = {};
  for (const [group, method, verb, path] of routes) {
    const methods = (groups[group] ??= {});
    methods[method] = async ({
      params,
      query,
      payload,
      signal,
    }: RequestOptions = {}) => {
      const url = new URL(
        path.replace(/\{(\w+)\}/g, (_, key: string) => {
          const value = params?.[key];
          if (!value || !/^[a-z0-9-]+$/i.test(value))
            throw new TypeError("Invalid path parameter " + key);
          return value;
        }),
        base,
      );
      for (const [key, value] of Object.entries(query ?? {}))
        if (value !== undefined) url.searchParams.set(key, String(value));
      const result = group === "jobs" && method === "get_result";
      const response = await send(url, {
        method: verb,
        signal,
        redirect: result ? "manual" : "error",
        credentials: "omit",
        headers: {
          Authorization: "Bearer " + token,
          ...(payload === undefined
            ? {}
            : { "Content-Type": "application/json" }),
        },
        body: JSON.stringify(payload),
      });
      if (result && (response.status === 202 || response.status === 303)) {
        const headers: Record<string, string> = {};
        for (const key of resultHeaders[response.status]) {
          const value = response.headers.get(key);
          if (!value) throw new TypeError("Missing result header " + key);
          headers[key] = value;
        }
        return {
          body: response.status === 202 ? await response.json() : undefined,
          headers,
        };
      }
      if (!response.ok || result) {
        const problem = await response.json().catch(() => undefined);
        throw new FelixError(
          response.status,
          problem && typeof problem.code === "string" ? problem : undefined,
        );
      }
      if (response.status !== 204) return response.json();
    };
  }
  const api = paginate(groups as ApiClient);
  const raw = api.jobs.create;
  /** Never block submission on a capacity hint or pass the API transport to storage. */
  async function create(
    options: Parameters<typeof raw>[0] | (FileJob & { signal?: AbortSignal }),
  ) {
    if (!("file" in options || "texts" in options)) return raw(options);
    const { signal } = options;
    signal?.throwIfAborted();
    const prepared = prepare(options);
    const { payload } = prepared;
    const hint = { kind: payload.kind, project_id: payload.project_id };
    const deadline = AbortSignal.timeout(2000);
    void api.jobs
      .hint({
        payload: hint,
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      })
      .catch(() => {});
    const created = await raw({ payload, signal }).catch((cause) => {
      if (cause instanceof FelixError && cause.status < 500) throw cause;
      throw new SubmissionError(payload.idempotency_key, cause);
    });
    await submitFile(created, prepared, signal);
    return created.job;
  }
  return {
    ...api,
    jobs: {
      ...api.jobs,
      create: create as Client["jobs"]["create"],
      get: (input) =>
        api.jobs.get(
          typeof input === "string" ? { params: { job_id: input } } : input,
        ),
      result: (id, options) =>
        waitForResult(
          id,
          (signal) => api.jobs.get({ params: { job_id: id }, signal }),
          (output, signal) =>
            api.jobs
              .get_result({ params: { job_id: id }, query: { output }, signal })
              .then((response) => response.headers),
          options,
        ),
      watch: (id, options) =>
        watch(
          id,
          realtimeUrl,
          (signal) => api.realtime.create_ticket({ signal }),
          (signal) => api.jobs.get({ params: { job_id: id }, signal }),
          options?.signal,
        ),
    },
  };
}

interface RequestOptions {
  params?: Record<string, string>;
  query?: Record<string, string | undefined>;
  payload?: unknown;
  signal?: AbortSignal;
}
export * from "./felix.js";
