import { Effect } from "effect";
import {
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
    const payload = yield* Effect.try({
      try: () => (prepared ??= prepare(options)),
      catch: (cause) =>
        cause instanceof TypeError || cause instanceof RangeError
          ? cause
          : new TypeError("Invalid job input"),
    });
    yield* api.jobs
      .hint({ payload: { kind: payload.kind, project_id: payload.project_id } })
      .pipe(
        Effect.timeout("2 seconds"),
        Effect.ignore,
        Effect.forkChild({ startImmediately: true }),
      );
    const created = yield* api.jobs.create({ payload });
    yield* Effect.tryPromise({
      try: (signal) => submitFile(created, options.file, signal),
      catch: (cause) =>
        cause instanceof UploadError
          ? cause
          : new UploadError(created.job.id, cause),
    });
    return created.job;
  });
}
export type Client = ApiClient & {
  jobs: { create(options: FileJob): ReturnType<typeof submit> };
};

/** Preserve the native API, including its typed failures and response modes. */
function withSubmission(api: ApiClient): Client {
  const raw = api.jobs.create;
  const create = (options: Parameters<typeof raw>[0] | FileJob) =>
    "file" in options ? submit(api, options) : raw(options);
  return {
    ...api,
    jobs: { ...api.jobs, create: create as Client["jobs"]["create"] },
  };
}

/** Build the Effect-native client. Supply an HttpClient layer to select the API transport. */
export const makeClient = (options: Parameters<typeof HttpApiClient.make>[1]) =>
  HttpApiClient.make(Api, options).pipe(Effect.map(withSubmission));
