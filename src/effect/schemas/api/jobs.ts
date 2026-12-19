// Generated from the Felix public contract.
import { Schema } from "effect";
import {
  HttpApiEndpoint,
  HttpApiGroup,
  HttpApiSchema,
  OpenApi,
} from "effect/http-api";
import {
  AlreadyIndexed,
  ContentDeleted,
  FreshSignInRequired,
  GrantLengthNotAllowed,
  IdempotencyKeyReused,
  InsufficientCredits,
  InvalidRequest,
  NotFound,
  OrganisationSuspended,
  PermissionDenied,
  TeamPlanRequired,
  WrongJobStatus,
} from "../errors.js";
import { Id } from "../ids.js";
import { jobScopes, uploadScopes } from "../key-scopes.js";
import {
  EmbeddingModel,
  JobKind,
  RunNumber,
  JobStatus,
  JobStatusReason,
  Model,
  OcrMediaType,
  OcrModel,
} from "../jobs.js";
import { IdempotencyKey, ListPage, ListQuery } from "../lists.js";
import { PageChoice, PageNumber } from "../pages.js";
import { access } from "./access-rule.js";
import { Timestamp } from "./common.js";
export const FileName = Schema.String.check(Schema.isBetweenLength(1, 255));
const jobInput = { project_id: Id, idempotency_key: IdempotencyKey };
export const OcrJobInput = Schema.Struct({
  kind: Schema.Literal("ocr"),
  ...jobInput,
  model: OcrModel,
  file_name: FileName,
  pages: Schema.optionalKey(PageChoice),
});
export const EmbeddingJobInput = Schema.Struct({
  kind: Schema.Literal("embedding"),
  ...jobInput,
  model: EmbeddingModel,
  file_name: FileName,
});
export const UploadJobInput = Schema.Union([OcrJobInput, EmbeddingJobInput]);
export const JobInput = UploadJobInput.annotate({
  identifier: "JobInput",
});
export const Job = Schema.Struct({
  id: Id,
  kind: JobKind,
  project_id: Id,
  model: Model,
  status: JobStatus,
  status_reason: Schema.NullOr(JobStatusReason),
  status_page: Schema.NullOr(PageNumber),
  run: RunNumber,
  file_name: Schema.NullOr(FileName),
  file_bytes: Schema.NullOr(Schema.Int),
  media_type: Schema.NullOr(OcrMediaType),
  pages: Schema.NullOr(PageChoice),
  part_count: Schema.NullOr(Schema.Int),
  parts_done: Schema.Int,
  searchable_run: Schema.NullOr(RunNumber),
  source_job_id: Schema.NullOr(Id),
  created_by: Id,
  api_key_id: Schema.NullOr(Id),
  created_at: Timestamp,
  run_started_at: Schema.NullOr(Timestamp),
  ended_at: Schema.NullOr(Timestamp),
  delete_after: Schema.NullOr(Timestamp),
}).annotate({ identifier: "Job" });
export const UploadForm = Schema.Struct({
  url: Schema.String,
  fields: Schema.Record(Schema.String, Schema.String),
  max_bytes: Schema.Int,
  expires_at: Timestamp,
}).annotate({ identifier: "UploadForm" });
export const NewJob = Schema.Struct({
  job: Job,
  upload: Schema.NullOr(UploadForm),
}).annotate({
  identifier: "NewJob",
});
export const JobResultOutput = Schema.Literals(["json", "markdown", "vectors"]);
export const PendingResult = HttpApiSchema.WithHeaders(
  Job.pipe(HttpApiSchema.status(202)),
  {
    "retry-after": Schema.String,
  },
);
export const ReadyResult = HttpApiSchema.WithHeaders(
  HttpApiSchema.Empty(303).annotate({
    description: "See Other. Fetch the signed location without a Felix token.",
  }),
  {
    location: Schema.String,
    "x-felix-run": Schema.String,
  },
);
export const JobListQuery = Schema.Struct({
  ...ListQuery.fields,
  project_id: Schema.optionalKey(Id),
});
export const JobDownload = Schema.Struct({
  run: Schema.NullOr(RunNumber),
  file: Schema.Literals(["source", "document_json", "document_md", "vectors"]),
  url: Schema.String,
  expires_at: Timestamp,
}).annotate({ identifier: "JobDownload" });
export const supportGrantLength = {
  shortestSeconds: 60 * 60,
  longestSeconds: 7 * 24 * 60 * 60,
} as const;
export const SupportGrant = Schema.Struct({
  id: Id,
  job_id: Id,
  granted_by: Id,
  expires_at: Timestamp,
  ended_at: Schema.NullOr(Timestamp),
  created_at: Timestamp,
}).annotate({ identifier: "SupportGrant" });
export const jobsDeletedAtOnce = 100;
export const JobDeletion = Schema.Struct({
  job_ids: Schema.UniqueArray(Id).check(
    Schema.isBetweenLength(1, jobsDeletedAtOnce),
  ),
}).annotate({ identifier: "JobDeletion" });
const jobParams = { job_id: Id };
const deleters = {
  key_scopes: jobScopes,
  project_role: "contribute",
  own_only: true,
  others_project_role: "manage",
  permission_for_all: "jobs:manage-all",
} as const;
const grantors = access({ permission: "support:grant-access" });
const readers = access({
  key_scopes: jobScopes,
  project_role: "view",
  permission_for_all: "jobs:read-all",
});
export const JobHint = Schema.Struct({
  project_id: Id,
  kind: Schema.Literals(["ocr", "embedding"]),
}).annotate({ identifier: "JobHint" });
export type JobHint = typeof JobHint.Type;
const contributors = access({
  key_scopes: uploadScopes,
  permission: "jobs:run",
  project_role: "contribute",
  creates_work: true,
});
export const JobsGroup = HttpApiGroup.make("jobs")
  .add(
    HttpApiEndpoint.post("index", "/jobs/:job_id/index", {
      params: jobParams,
      payload: Schema.Struct({ idempotency_key: IdempotencyKey }),
      success: Schema.Struct({ id: Id }),
      error: [
        PermissionDenied,
        NotFound,
        OrganisationSuspended,
        IdempotencyKeyReused,
        TeamPlanRequired,
        WrongJobStatus,
        AlreadyIndexed,
      ],
    }).annotateMerge(
      access({
        key_scopes: ["index"],
        permission: "jobs:run",
        project_role: "contribute",
        creates_work: true,
      }),
    ),
  )
  .add(
    HttpApiEndpoint.post("hint", "/jobs/hint", {
      payload: JobHint,
      error: [PermissionDenied, NotFound, OrganisationSuspended],
    })
      .annotateMerge(contributors)
      .annotate(
        OpenApi.Description,
        "Ask to warm the OCR or embedding pool before uploading a file. Free and rate-limited. Subject to job permissions, available credits and capacity. No job or reservation is created, and no machine is guaranteed.",
      ),
  )
  .add(
    HttpApiEndpoint.post("create", "/jobs", {
      payload: JobInput,
      success: NewJob,
      error: [
        PermissionDenied,
        NotFound,
        OrganisationSuspended,
        IdempotencyKeyReused,
      ],
    }).annotateMerge(contributors),
  )
  .add(
    HttpApiEndpoint.get("list", "/jobs", {
      query: JobListQuery,
      success: ListPage(Job),
    }).annotateMerge(
      access({ key_scopes: jobScopes, permission_for_all: "jobs:read-all" }),
    ),
  )
  .add(
    HttpApiEndpoint.get("get", "/jobs/:job_id", {
      params: jobParams,
      success: Job,
      error: NotFound,
    }).annotateMerge(readers),
  )
  .add(
    HttpApiEndpoint.get("get_result", "/jobs/:job_id/result", {
      params: jobParams,
      query: { output: Schema.optionalKey(JobResultOutput) },
      success: [PendingResult, ReadyResult],
      error: [NotFound, InvalidRequest, WrongJobStatus],
    })
      .annotateMerge(readers)
      .annotate(
        OpenApi.Description,
        "While active, returns 202 with job progress and Retry-After. A complete or partial result redirects with 303 to a signed URL for the current run. Omit output for JSON, or select markdown for OCR or vectors for embeddings. Indexing has no file. Use downloads to recover files after failure or cancellation.",
      ),
  )
  .add(
    HttpApiEndpoint.get("list_downloads", "/jobs/:job_id/downloads", {
      params: jobParams,
      success: Schema.Array(JobDownload),
      error: NotFound,
    }).annotateMerge(readers),
  )
  .add(
    HttpApiEndpoint.post("cancel", "/jobs/:job_id/cancel", {
      params: jobParams,
      success: Job,
      error: [PermissionDenied, NotFound, WrongJobStatus],
    }).annotateMerge(
      access({
        key_scopes: jobScopes,
        project_role: "contribute",
        own_only: true,
        permission_for_all: "jobs:manage-all",
      }),
    ),
  )
  .add(
    HttpApiEndpoint.post("retry", "/jobs/:job_id/retry", {
      params: jobParams,
      success: Job,
      error: [
        PermissionDenied,
        NotFound,
        OrganisationSuspended,
        WrongJobStatus,
        InsufficientCredits,
      ],
    }).annotateMerge(
      access({
        key_scopes: jobScopes,
        permission: "jobs:run",
        project_role: "contribute",
        own_only: true,
        creates_work: true,
      }),
    ),
  )
  .add(
    HttpApiEndpoint.delete("delete", "/jobs/:job_id", {
      params: jobParams,
      error: [PermissionDenied, NotFound],
    }).annotateMerge(access(deleters)),
  )
  .add(
    HttpApiEndpoint.post("delete_many", "/jobs/bulk-delete", {
      payload: JobDeletion,
      error: [PermissionDenied, NotFound, FreshSignInRequired],
    }).annotateMerge(access({ ...deleters, fresh_sign_in: true })),
  )
  .add(
    HttpApiEndpoint.post("grant_support", "/jobs/:job_id/support_grants", {
      params: jobParams,
      payload: Schema.Struct({ length_seconds: Schema.Int }),
      success: SupportGrant,
      error: [
        PermissionDenied,
        NotFound,
        GrantLengthNotAllowed,
        WrongJobStatus,
        ContentDeleted,
      ],
    })
      .annotateMerge(grantors)
      .annotate(
        OpenApi.Description,
        "Lets Felix staff open this one job for `length_seconds`, from an hour " +
          `(${supportGrantLength.shortestSeconds}) to a week (${supportGrantLength.longestSeconds}) ` +
          "inclusive. A length outside that is refused with " +
          "`grant_length_not_allowed`. The grant's `expires_at` is that long after the request " +
          "arrives, by the service's clock. A job still waiting for " +
          "its file is refused with `wrong_job_status`, and one whose content is deleted with " +
          "`content_deleted`. A job marked as deleted is not found. A grant that would " +
          "outlast the job's content is given with `expires_at` cut back to the job's " +
          "`delete_after`.",
      ),
  )
  .add(
    HttpApiEndpoint.get("list_support_grants", "/jobs/:job_id/support_grants", {
      params: jobParams,
      success: Schema.Array(SupportGrant),
      error: [PermissionDenied, NotFound],
    }).annotateMerge(grantors),
  )
  .add(
    HttpApiEndpoint.post(
      "end_support_grant",
      "/jobs/:job_id/support_grants/:grant_id/end",
      {
        params: { job_id: Id, grant_id: Id },
        success: SupportGrant,
        error: [PermissionDenied, NotFound],
      },
    ).annotateMerge(grantors),
  );
