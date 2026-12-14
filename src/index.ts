import { routes, type Client as ApiClient, type Job } from "./generated.js";
import { prepare, submitFile, type FileJob } from "./submission.js";
import { FelixError } from "./storage.js";
export { FelixError, upload } from "./storage.js";
export { type FileJob, UploadError } from "./submission.js";
export type * from "./generated.js";

export interface Options {
  readonly baseUrl: string;
  readonly token: string;
  readonly fetch?: typeof globalThis.fetch;
}

/** A file call returns the submitted job. A payload call keeps its signed upload form. */
export type Client = ApiClient & {
  jobs: { create(options: FileJob & { signal?: AbortSignal }): Promise<Job> };
};

/** Bind a bearer token to a fixed HTTPS origin. Redirects and automatic retries are disabled. */
export function createClient({
  baseUrl,
  token,
  fetch: send = globalThis.fetch,
}: Options): Client {
  const base = new URL(baseUrl);
  if (
    base.protocol !== "https:" ||
    base.href !== base.origin + "/" ||
    !token.trim()
  )
    throw new TypeError("Expected an HTTPS origin and a bearer token");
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
      const response = await send(url, {
        method: verb,
        signal,
        redirect: "error",
        credentials: "omit",
        headers: {
          Authorization: "Bearer " + token,
          ...(payload === undefined
            ? {}
            : { "Content-Type": "application/json" }),
        },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const problem = await response.json().catch(() => undefined);
        throw new FelixError(
          response.status,
          problem && typeof problem.code === "string" ? problem : undefined,
        );
      }
      if (response.status !== 204) return response.json();
    };
  }
  const api = groups as ApiClient;
  const raw = api.jobs.create;
  /** Never block submission on a capacity hint or pass the API transport to storage. */
  async function create(
    options: Parameters<typeof raw>[0] | (FileJob & { signal?: AbortSignal }),
  ) {
    if (!("file" in options)) return raw(options);
    const { file, signal } = options;
    signal?.throwIfAborted();
    const payload = prepare(options);
    const hint = { kind: payload.kind, project_id: payload.project_id };
    const deadline = AbortSignal.timeout(2000);
    void api.jobs
      .hint({
        payload: hint,
        signal: signal ? AbortSignal.any([signal, deadline]) : deadline,
      })
      .catch(() => {});
    const created = await raw({ payload, signal });
    await submitFile(created, file, signal);
    return created.job;
  }
  return {
    ...api,
    jobs: { ...api.jobs, create: create as Client["jobs"]["create"] },
  };
}

interface RequestOptions {
  params?: Record<string, string>;
  query?: Record<string, string | undefined>;
  payload?: unknown;
  signal?: AbortSignal;
}
