import {
  routes,
  type Client,
  type Problem,
  type UploadForm,
} from "./generated.js";
export type * from "./generated.js";

export interface Options {
  readonly baseUrl: string;
  readonly token: string;
  readonly fetch?: typeof globalThis.fetch;
}

/** A failed API response. The request, bearer token and signed URLs stay out of the message. */
export class FelixError extends Error {
  constructor(
    readonly status: number,
    readonly problem?: Problem,
  ) {
    super(`Felix returned HTTP ${status}`);
    this.name = "FelixError";
  }
}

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
  return groups as Client;
}

interface RequestOptions {
  params?: Record<string, string>;
  query?: Record<string, string | undefined>;
  payload?: unknown;
  signal?: AbortSignal;
}

/** Post the signed fields unchanged, followed by the file. Never send a bearer token to storage. */
export async function upload(
  form: UploadForm,
  file: Blob,
  signal?: AbortSignal,
): Promise<void> {
  const destination = new URL(form.url);
  if (
    destination.protocol !== "https:" ||
    destination.username ||
    destination.password
  )
    throw new TypeError("Expected an HTTPS upload URL");
  if (!file.size || file.size > form.max_bytes)
    throw new RangeError("File outside the signed size limit");
  const body = new FormData();
  for (const [name, value] of Object.entries(form.fields))
    body.append(name, value);
  body.append("file", file, "file");
  const response = await fetch(destination, {
    method: "POST",
    body,
    signal,
    credentials: "omit",
    redirect: "error",
  });
  if (!response.ok) throw new FelixError(response.status);
}
