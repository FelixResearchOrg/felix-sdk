// Generated from docs/openapi.json. Do not edit.
export type UnavailableEncoded = {
  detail: string;
  instance?: string;
  code: "unavailable";
  request_id: string;
  type: "https://api.felixresearch.com/problems/unavailable";
  status?: 503;
  title?: "The service cannot do this now";
};
export type InternalErrorEncoded = {
  detail: string;
  instance?: string;
  code: "internal_error";
  request_id: string;
  type: "https://api.felixresearch.com/problems/internal_error";
  status?: 500;
  title?: "Something went wrong on our side";
};
export type RateLimitedEncoded = {
  detail: string;
  instance?: string;
  code: "rate_limited";
  request_id: string;
  retry_after?: number;
  type: "https://api.felixresearch.com/problems/rate_limited";
  status?: 429;
  title?: "Too many requests";
};
export type OrganisationBeingDeletedEncoded = {
  detail: string;
  instance?: string;
  code: "organisation_being_deleted";
  request_id: string;
  type: "https://api.felixresearch.com/problems/organisation_being_deleted";
  status?: 403;
  title?: "The organisation is being deleted";
};
export type PermissionDeniedEncoded = {
  detail: string;
  instance?: string;
  code: "permission_denied";
  request_id: string;
  type: "https://api.felixresearch.com/problems/permission_denied";
  status?: 403;
  title?: "The caller may not do this";
};
export type UnauthenticatedEncoded = {
  detail: string;
  instance?: string;
  code: "unauthenticated";
  request_id: string;
  type: "https://api.felixresearch.com/problems/unauthenticated";
  status?: 401;
  title?: "The request is not signed in";
};
export type InvalidRequestEncoded = {
  detail: string;
  instance?: string;
  code: "invalid_request";
  request_id: string;
  type: "https://api.felixresearch.com/problems/invalid_request";
  status?: 400;
  title?: "The request is not valid";
};
export type RealtimeTicket = { ticket: string; expires_at: string };
export type TeamPlanRequiredEncoded = {
  detail: string;
  instance?: string;
  code: "team_plan_required";
  request_id: string;
  type: "https://api.felixresearch.com/problems/team_plan_required";
  status?: 403;
  title?: "This needs the team plan";
};
export type Seat = {
  id: string;
  user_id: string | null;
  monthly_credits: string;
};
export type NoBillingAccountEncoded = {
  detail: string;
  instance?: string;
  code: "no_billing_account";
  request_id: string;
  type: "https://api.felixresearch.com/problems/no_billing_account";
  status?: 409;
  title?: "The organisation has no billing account yet";
};
export type StripeHandOff = { url: string };
export type FreshSignInRequiredEncoded = {
  detail: string;
  instance?: string;
  code: "fresh_sign_in_required";
  request_id: string;
  type: "https://api.felixresearch.com/problems/fresh_sign_in_required";
  status?: 401;
  title?: "Sign in again to do this";
};
export type Organisation = {
  id: string;
  name: string | null;
  plan: "individual" | "team";
  retention_days: number;
  credit_warning_percent: number;
  left_team_plan_at: string | null;
  suspension_reason: string | null;
  erase_after: string | null;
};
export type AlreadyOnTeamPlanEncoded = {
  detail: string;
  instance?: string;
  code: "already_on_team_plan";
  request_id: string;
  type: "https://api.felixresearch.com/problems/already_on_team_plan";
  status?: 409;
  title?: "The organisation is on the team plan already";
};
export type UsageRecord = {
  id: string;
  job_id: string;
  run: number;
  project_id: string;
  kind: "ocr" | "embedding" | "indexing";
  model: "felix-ocr-1" | "felix-embed-1";
  outcome: "completed" | "completed_with_errors" | "failed" | "cancelled";
  pages: number;
  failed_pages: number;
  tokens: number;
  user_id: string;
  api_key_id: string | null;
  credits_charged: string;
  started_at: string;
  ended_at: string;
};
export type CreditEntry = {
  id: string;
  kind: "grant" | "monthly" | "purchase" | "transfer";
  amount: string;
  seat_id: string | null;
  from_seat_id: string | null;
  user_id: string | null;
  created_at: string;
};
export type CreditBalance = { shared: string; own: string | null };
export type NotFoundEncoded = {
  detail: string;
  instance?: string;
  code: "not_found";
  request_id: string;
  type: "https://api.felixresearch.com/problems/not_found";
  status?: 404;
  title?: "Not found";
};
export type SearchResults = {
  searched_by: "keywords";
  results: Array<SearchResult>;
};
export type SearchResult = {
  job_id: string;
  project_id: string;
  page: number;
  position: number;
  kind: "heading" | "paragraph" | "list_item" | "table" | "figure";
  chart?: true;
  text: string;
};
export type SearchInput = {
  query: string;
  project_id?: string;
  except_project_id?: string;
  limit?: number;
};
export type SupportGrant = {
  id: string;
  job_id: string;
  granted_by: string;
  expires_at: string;
  ended_at: string | null;
  created_at: string;
};
export type ContentDeletedEncoded = {
  detail: string;
  instance?: string;
  code: "content_deleted";
  request_id: string;
  type: "https://api.felixresearch.com/problems/content_deleted";
  status?: 410;
  title?: "The job's content is deleted";
};
export type WrongJobStatusEncoded = {
  detail: string;
  instance?: string;
  code: "wrong_job_status";
  request_id: string;
  type: "https://api.felixresearch.com/problems/wrong_job_status";
  status?: 409;
  title?: "The job's status does not allow this";
};
export type GrantLengthNotAllowedEncoded = {
  detail: string;
  instance?: string;
  code: "grant_length_not_allowed";
  request_id: string;
  type: "https://api.felixresearch.com/problems/grant_length_not_allowed";
  status?: 422;
  title?: "A grant cannot last for that time";
};
export type JobDeletion = { job_ids: Array<string> };
export type InsufficientCreditsEncoded = {
  detail: string;
  instance?: string;
  code: "insufficient_credits";
  request_id: string;
  type: "https://api.felixresearch.com/problems/insufficient_credits";
  status?: 402;
  title?: "There are not enough credits";
};
export type OrganisationSuspendedEncoded = {
  detail: string;
  instance?: string;
  code: "organisation_suspended";
  request_id: string;
  type: "https://api.felixresearch.com/problems/organisation_suspended";
  status?: 403;
  title?: "The organisation is suspended";
};
export type Job = {
  id: string;
  kind: "ocr" | "embedding" | "indexing";
  project_id: string;
  model: "felix-ocr-1" | "felix-embed-1";
  status:
    | "awaiting_upload"
    | "checking"
    | "queued"
    | "running"
    | "refused"
    | "expired"
    | "completed"
    | "completed_with_errors"
    | "failed"
    | "cancelled";
  status_reason:
    | "insufficient_credits"
    | "unsupported_type"
    | "encrypted"
    | "unreadable"
    | "empty"
    | "empty_line"
    | "line_too_long"
    | "too_many_lines"
    | "too_many_pages"
    | "page_not_in_file"
    | "every_page_failed"
    | "indexing_failed"
    | "source_unavailable"
    | "stalled"
    | "check_failed"
    | null;
  status_page: number | null;
  run: number;
  file_name: string | null;
  file_bytes: number | null;
  media_type:
    | "application/pdf"
    | "image/png"
    | "image/jpeg"
    | "image/tiff"
    | "image/heic"
    | null;
  pages: string | null;
  part_count: number | null;
  parts_done: number;
  searchable_run: number | null;
  source_job_id: string | null;
  created_by: string;
  api_key_id: string | null;
  created_at: string;
  run_started_at: string | null;
  ended_at: string | null;
  delete_after: string | null;
};
export type JobDownload = {
  run: number | null;
  file: "source" | "document_json" | "document_md" | "vectors";
  url: string;
  expires_at: string;
};
export type IdempotencyKeyReusedEncoded = {
  detail: string;
  instance?: string;
  code: "idempotency_key_reused";
  request_id: string;
  type: "https://api.felixresearch.com/problems/idempotency_key_reused";
  status?: 422;
  title?: "The idempotency key was used for a different request";
};
export type NewJob = { job: Job; upload: UploadForm | null };
export type UploadForm = {
  url: string;
  fields: Record<string, string>;
  max_bytes: number;
  expires_at: string;
};
export type JobInput =
  | {
      kind: "ocr";
      project_id: string;
      idempotency_key: string;
      model: "felix-ocr-1";
      file_name: string;
      pages?: string;
    }
  | {
      kind: "embedding";
      project_id: string;
      idempotency_key: string;
      model: "felix-embed-1";
      file_name: string;
    };
export type JobHint = { project_id: string; kind: "ocr" | "embedding" };
export type AlreadyIndexedEncoded = {
  detail: string;
  instance?: string;
  code: "already_indexed";
  request_id: string;
  type: "https://api.felixresearch.com/problems/already_indexed";
  status?: 409;
  title?: "The document is already indexed";
};
export type AuditEntry = {
  id: string;
  created_at: string;
  actor: AuditActor;
  action: string;
  target_kind: string | null;
  target_id: string | null;
  ip_address: string | null;
  detail: unknown | null;
};
export type AuditActor =
  | { kind: "member"; user_id: string }
  | { kind: "api_key"; api_key_id: string }
  | { kind: "staff" | "service" };
export type WebhookSigningSecret = { signing_secret: string };
export type WebhookUrlRefusedEncoded = {
  detail: string;
  instance?: string;
  code: "webhook_url_refused";
  request_id: string;
  reason:
    | "unparsable"
    | "not_https"
    | "credentials"
    | "port"
    | "ip_literal"
    | "local_name";
  type: "https://api.felixresearch.com/problems/webhook_url_refused";
  status?: 400;
  title?: "The webhook's URL is refused";
};
export type Webhook = {
  id: string;
  url: string;
  name: string | null;
  progress_events: boolean;
  failing_since: string | null;
  disabled_at: string | null;
  created_at: string;
};
export type WebhookUpdate = {
  url?: string;
  name?: string | null;
  progress_events?: boolean;
  enabled?: boolean;
};
export type WebhookLimitReachedEncoded = {
  detail: string;
  instance?: string;
  code: "webhook_limit_reached";
  request_id: string;
  type: "https://api.felixresearch.com/problems/webhook_limit_reached";
  status?: 409;
  title?: "The organisation has as many webhooks as it may";
};
export type NewWebhook = {
  id: string;
  url: string;
  name: string | null;
  progress_events: boolean;
  failing_since: string | null;
  disabled_at: string | null;
  created_at: string;
  signing_secret: string;
};
export type WebhookInput = {
  url: string;
  name?: string | null;
  progress_events?: boolean;
};
export type ApiKey = {
  id: string;
  name: string;
  prefix: string;
  scopes: Array<
    "ocr" | "embed" | "index" | "search" | "members:write" | "webhooks:write"
  >;
  projects: Array<ApiKeyProject>;
  created_by: string;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
};
export type ApiKeyProject = {
  project_id: string;
  role: "view" | "contribute" | "manage";
};
export type NewApiKey = {
  id: string;
  name: string;
  prefix: string;
  scopes: Array<
    "ocr" | "embed" | "index" | "search" | "members:write" | "webhooks:write"
  >;
  projects: Array<ApiKeyProject>;
  created_by: string;
  expires_at: string | null;
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
  value: string;
};
export type ApiKeyInput = {
  name: string;
  scopes: Array<
    "ocr" | "embed" | "index" | "search" | "members:write" | "webhooks:write"
  >;
  projects: Array<ApiKeyProject>;
  expires_at?: string;
};
export type ProjectMember = {
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: "view" | "contribute" | "manage";
};
export type ProjectMemberInput = { role: "view" | "contribute" | "manage" };
export type Project = {
  id: string;
  name: string;
  shared_role: "view" | "contribute" | "manage" | null;
  caller_role: "view" | "contribute" | "manage";
  grantable_role: "view" | "contribute" | "manage" | null;
  erase_after: string | null;
  created_at: string;
};
export type ProjectUpdate = {
  name?: string;
  shared_role?: "view" | "contribute" | "manage" | null;
};
export type ProjectInput = { name: string };
export type RoleInUseEncoded = {
  detail: string;
  instance?: string;
  code: "role_in_use";
  request_id: string;
  type: "https://api.felixresearch.com/problems/role_in_use";
  status?: 409;
  title?: "Members still hold this role";
};
export type BuiltInRoleUnchangeableEncoded = {
  detail: string;
  instance?: string;
  code: "built_in_role";
  request_id: string;
  type: "https://api.felixresearch.com/problems/built_in_role";
  status?: 409;
  title?: "A built-in role cannot be changed";
};
export type LastOwnerEncoded = {
  detail: string;
  instance?: string;
  code: "last_owner";
  request_id: string;
  type: "https://api.felixresearch.com/problems/last_owner";
  status?: 409;
  title?: "The organisation must keep an owner";
};
export type RoleNameTakenEncoded = {
  detail: string;
  instance?: string;
  code: "role_name_taken";
  request_id: string;
  type: "https://api.felixresearch.com/problems/role_name_taken";
  status?: 409;
  title?: "Another role has this name";
};
export type Role = {
  id: string;
  name: string;
  built_in: boolean;
  permissions: Array<
    | "jobs:run"
    | "projects:create"
    | "members:read"
    | "usage:read"
    | "keys:create-own"
    | "jobs:read-all"
    | "jobs:manage-all"
    | "projects:manage-all"
    | "keys:manage-all"
    | "members:manage"
    | "roles:manage"
    | "webhooks:manage"
    | "audit:read"
    | "support:grant-access"
    | "organisation:settings"
    | "billing:manage"
    | "organisation:own"
  >;
};
export type RoleInput = {
  name: string;
  permissions: Array<
    | "jobs:run"
    | "projects:create"
    | "members:read"
    | "usage:read"
    | "keys:create-own"
    | "jobs:read-all"
    | "jobs:manage-all"
    | "projects:manage-all"
    | "keys:manage-all"
    | "members:manage"
    | "roles:manage"
    | "webhooks:manage"
    | "audit:read"
    | "support:grant-access"
    | "organisation:settings"
    | "billing:manage"
    | "organisation:own"
  >;
};
export type DirectoryManagedEncoded = {
  detail: string;
  instance?: string;
  code: "directory_managed";
  request_id: string;
  type: "https://api.felixresearch.com/problems/directory_managed";
  status?: 409;
  title?: "The membership is managed by a directory";
};
export type Member = {
  user_id: string;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role_id: string;
  joined_at: string;
};
export type MemberUpdate = { role_id: string };
export type AlreadyMemberEncoded = {
  detail: string;
  instance?: string;
  code: "already_member";
  request_id: string;
  type: "https://api.felixresearch.com/problems/already_member";
  status?: 409;
  title?: "The person is a member already";
};
export type Invitation = { email: string; role_id: string };
export type JobsWouldBeDeletedEncoded = {
  detail: string;
  instance?: string;
  code: "jobs_would_be_deleted";
  request_id: string;
  jobs: number;
  type: "https://api.felixresearch.com/problems/jobs_would_be_deleted";
  status?: 409;
  title?: "Fewer days would delete jobs";
};
export type OrganisationSettings = {
  name?: string;
  retention_days?: number;
  credit_warning_percent?: number;
  confirm_jobs_deleted?: number;
};
export type Me = {
  user: {
    id: string;
    email: string;
    first_name: string | null;
    last_name: string | null;
  };
  organisation: {
    id: string;
    name: string | null;
    plan: "individual" | "team";
  };
  role_id: string;
  role_name: string;
  permissions: Array<
    | "jobs:run"
    | "projects:create"
    | "members:read"
    | "usage:read"
    | "keys:create-own"
    | "jobs:read-all"
    | "jobs:manage-all"
    | "projects:manage-all"
    | "keys:manage-all"
    | "members:manage"
    | "roles:manage"
    | "webhooks:manage"
    | "audit:read"
    | "support:grant-access"
    | "organisation:settings"
    | "billing:manage"
    | "organisation:own"
  >;
};
export type Block =
  | {
      kind: "heading";
      page: number;
      position: number;
      box: { left: number; top: number; right: number; bottom: number };
      text: string;
      level: 1 | 2;
    }
  | {
      kind: "paragraph" | "list_item";
      page: number;
      position: number;
      box: { left: number; top: number; right: number; bottom: number };
      text: string;
    }
  | {
      kind: "table";
      page: number;
      position: number;
      box: { left: number; top: number; right: number; bottom: number };
      text: string;
      cells: Array<{
        row: number;
        column: number;
        row_span: number;
        column_span: number;
        text: string;
      }>;
    }
  | {
      kind: "figure";
      page: number;
      position: number;
      box: { left: number; top: number; right: number; bottom: number };
      text: string;
      chart?: true;
      caption: string | null;
    };
export type Page = { page: number; blocks: Array<Block> };
export type FailedPage = {
  page: number;
  reason:
    | "no_gpu"
    | "place_lapsed"
    | "unreadable"
    | "model_failed"
    | "result_invalid";
};
export type Document = { pages: Array<Page>; failed: Array<FailedPage> };
export type EmbeddingDocument = {
  model: "felix-embed-1";
  dimensions: number;
  line_count: number;
  missing: Array<{
    first_line: number;
    line_count: number;
    reason:
      | "no_gpu"
      | "place_lapsed"
      | "unreadable"
      | "model_failed"
      | "result_invalid"
      | null;
  }>;
};
export type WebhookEvent =
  | {
      type: "job.ended";
      timestamp: string;
      data: {
        job_id: string;
        outcome:
          | "refused"
          | "completed"
          | "completed_with_errors"
          | "failed"
          | "cancelled";
      };
    }
  | {
      type: "job.progress";
      timestamp: string;
      data: { job_id: string; percent: 25 | 50 | 75 };
    };
export type Problem =
  | UnavailableEncoded
  | InternalErrorEncoded
  | RateLimitedEncoded
  | OrganisationBeingDeletedEncoded
  | PermissionDeniedEncoded
  | UnauthenticatedEncoded
  | InvalidRequestEncoded
  | TeamPlanRequiredEncoded
  | NoBillingAccountEncoded
  | FreshSignInRequiredEncoded
  | AlreadyOnTeamPlanEncoded
  | NotFoundEncoded
  | ContentDeletedEncoded
  | WrongJobStatusEncoded
  | GrantLengthNotAllowedEncoded
  | InsufficientCreditsEncoded
  | OrganisationSuspendedEncoded
  | IdempotencyKeyReusedEncoded
  | AlreadyIndexedEncoded
  | WebhookUrlRefusedEncoded
  | WebhookLimitReachedEncoded
  | RoleInUseEncoded
  | BuiltInRoleUnchangeableEncoded
  | LastOwnerEncoded
  | RoleNameTakenEncoded
  | DirectoryManagedEncoded
  | AlreadyMemberEncoded
  | JobsWouldBeDeletedEncoded;
export const activeStatuses = [
  "awaiting_upload",
  "checking",
  "queued",
  "running",
] as const;
export const endedOutcomes = [
  "refused",
  "completed",
  "completed_with_errors",
  "failed",
  "cancelled",
] as const;
export const progressPercents = [25, 50, 75] as const;
export type JobsGetResultResponse =
  | { body: Job; headers: { "retry-after": string } }
  | { body: undefined; headers: { location: string; "x-felix-run": string } };
export const resultHeaders = {
  "202": ["retry-after"],
  "303": ["location", "x-felix-run"],
} as const;
export type Client = {
  me: {
    /** GET /v1/me */
    get(options?: { signal?: AbortSignal }): Promise<Me>;
  };
  organisation: {
    /** GET /v1/organisation */
    get(options?: { signal?: AbortSignal }): Promise<Organisation>;
    /** PATCH /v1/organisation */
    update(options: {
      payload: OrganisationSettings;
      signal?: AbortSignal;
    }): Promise<Organisation>;
    /** DELETE /v1/organisation */
    delete(options?: { signal?: AbortSignal }): Promise<Organisation>;
    /** POST /v1/organisation/cancel_deletion */
    cancel_deletion(options?: { signal?: AbortSignal }): Promise<Organisation>;
  };
  members: {
    /** GET /v1/members */
    list(options?: {
      query?: { cursor?: string; limit?: string };
      signal?: AbortSignal;
    }): Promise<{ items: Array<Member>; next_cursor: string | null }>;
    /** POST /v1/members/invitations */
    invite(options: {
      payload: Invitation;
      signal?: AbortSignal;
    }): Promise<void>;
    /** PATCH /v1/members/{user_id} */
    update(options: {
      params: { user_id: string };
      payload: MemberUpdate;
      signal?: AbortSignal;
    }): Promise<Member>;
    /** DELETE /v1/members/{user_id} */
    remove(options: {
      params: { user_id: string };
      signal?: AbortSignal;
    }): Promise<void>;
  };
  roles: {
    /** GET /v1/roles */
    list(options?: { signal?: AbortSignal }): Promise<Array<Role>>;
    /** POST /v1/roles */
    create(options: {
      payload: RoleInput;
      signal?: AbortSignal;
    }): Promise<Role>;
    /** PUT /v1/roles/{role_id} */
    update(options: {
      params: { role_id: string };
      payload: RoleInput;
      signal?: AbortSignal;
    }): Promise<Role>;
    /** DELETE /v1/roles/{role_id} */
    delete(options: {
      params: { role_id: string };
      signal?: AbortSignal;
    }): Promise<void>;
  };
  projects: {
    /** GET /v1/projects */
    list(options?: {
      query?: { cursor?: string; limit?: string; being_deleted?: "true" };
      signal?: AbortSignal;
    }): Promise<{ items: Array<Project>; next_cursor: string | null }>;
    /** POST /v1/projects */
    create(options: {
      payload: ProjectInput;
      signal?: AbortSignal;
    }): Promise<Project>;
    /** GET /v1/projects/{project_id} */
    get(options: {
      params: { project_id: string };
      signal?: AbortSignal;
    }): Promise<Project>;
    /** PATCH /v1/projects/{project_id} */
    update(options: {
      params: { project_id: string };
      payload: ProjectUpdate;
      signal?: AbortSignal;
    }): Promise<Project>;
    /** DELETE /v1/projects/{project_id} */
    delete(options: {
      params: { project_id: string };
      signal?: AbortSignal;
    }): Promise<Project>;
    /** POST /v1/projects/{project_id}/cancel_deletion */
    cancel_deletion(options: {
      params: { project_id: string };
      signal?: AbortSignal;
    }): Promise<Project>;
    /** GET /v1/projects/{project_id}/members */
    list_members(options: {
      params: { project_id: string };
      signal?: AbortSignal;
    }): Promise<Array<ProjectMember>>;
    /** PUT /v1/projects/{project_id}/members/{user_id} */
    set_member(options: {
      params: { project_id: string; user_id: string };
      payload: ProjectMemberInput;
      signal?: AbortSignal;
    }): Promise<ProjectMember>;
    /** DELETE /v1/projects/{project_id}/members/{user_id} */
    remove_member(options: {
      params: { project_id: string; user_id: string };
      signal?: AbortSignal;
    }): Promise<void>;
  };
  api_keys: {
    /** GET /v1/access */
    access(options?: {
      signal?: AbortSignal;
    }): Promise<{
      scopes: Array<
        | "ocr"
        | "embed"
        | "index"
        | "search"
        | "members:write"
        | "webhooks:write"
      >;
      projects: Array<{
        project_id: string;
        role: "view" | "contribute" | "manage";
        name: string;
      }>;
    }>;
    /** GET /v1/api_keys */
    list(options?: {
      query?: {
        cursor?: string;
        limit?: string;
        created_by?: string;
        active?: "true";
      };
      signal?: AbortSignal;
    }): Promise<{ items: Array<ApiKey>; next_cursor: string | null }>;
    /** POST /v1/api_keys */
    create(options: {
      payload: ApiKeyInput;
      signal?: AbortSignal;
    }): Promise<NewApiKey>;
    /** POST /v1/api_keys/{api_key_id}/revoke */
    revoke(options: {
      params: { api_key_id: string };
      signal?: AbortSignal;
    }): Promise<ApiKey>;
  };
  webhooks: {
    /** GET /v1/webhooks */
    list(options?: { signal?: AbortSignal }): Promise<Array<Webhook>>;
    /** POST /v1/webhooks */
    create(options: {
      payload: WebhookInput;
      signal?: AbortSignal;
    }): Promise<NewWebhook>;
    /** PATCH /v1/webhooks/{webhook_id} */
    update(options: {
      params: { webhook_id: string };
      payload: WebhookUpdate;
      signal?: AbortSignal;
    }): Promise<Webhook>;
    /** DELETE /v1/webhooks/{webhook_id} */
    delete(options: {
      params: { webhook_id: string };
      signal?: AbortSignal;
    }): Promise<void>;
    /** POST /v1/webhooks/{webhook_id}/rotate_secret */
    rotate_secret(options: {
      params: { webhook_id: string };
      signal?: AbortSignal;
    }): Promise<WebhookSigningSecret>;
  };
  audit: {
    /** GET /v1/audit */
    list(options?: {
      query?: { cursor?: string; limit?: string };
      signal?: AbortSignal;
    }): Promise<{ items: Array<AuditEntry>; next_cursor: string | null }>;
  };
  jobs: {
    /** POST /v1/jobs/{job_id}/index */
    index(options: {
      params: { job_id: string };
      payload: { idempotency_key: string };
      signal?: AbortSignal;
    }): Promise<{ id: string }>;
    /** POST /v1/jobs/hint */
    hint(options: { payload: JobHint; signal?: AbortSignal }): Promise<void>;
    /** POST /v1/jobs */
    create(options: {
      payload: JobInput;
      signal?: AbortSignal;
    }): Promise<NewJob>;
    /** GET /v1/jobs */
    list(options?: {
      query?: { cursor?: string; limit?: string; project_id?: string };
      signal?: AbortSignal;
    }): Promise<{ items: Array<Job>; next_cursor: string | null }>;
    /** GET /v1/jobs/{job_id} */
    get(options: {
      params: { job_id: string };
      signal?: AbortSignal;
    }): Promise<Job>;
    /** DELETE /v1/jobs/{job_id} */
    delete(options: {
      params: { job_id: string };
      signal?: AbortSignal;
    }): Promise<void>;
    /** GET /v1/jobs/{job_id}/result */
    get_result(options: {
      params: { job_id: string };
      query?: { output?: "json" | "markdown" | "vectors" };
      signal?: AbortSignal;
    }): Promise<JobsGetResultResponse>;
    /** GET /v1/jobs/{job_id}/downloads */
    list_downloads(options: {
      params: { job_id: string };
      signal?: AbortSignal;
    }): Promise<Array<JobDownload>>;
    /** POST /v1/jobs/{job_id}/cancel */
    cancel(options: {
      params: { job_id: string };
      signal?: AbortSignal;
    }): Promise<Job>;
    /** POST /v1/jobs/{job_id}/retry */
    retry(options: {
      params: { job_id: string };
      signal?: AbortSignal;
    }): Promise<Job>;
    /** POST /v1/jobs/bulk-delete */
    delete_many(options: {
      payload: JobDeletion;
      signal?: AbortSignal;
    }): Promise<void>;
    /** POST /v1/jobs/{job_id}/support_grants */
    grant_support(options: {
      params: { job_id: string };
      payload: { length_seconds: number };
      signal?: AbortSignal;
    }): Promise<SupportGrant>;
    /** GET /v1/jobs/{job_id}/support_grants */
    list_support_grants(options: {
      params: { job_id: string };
      signal?: AbortSignal;
    }): Promise<Array<SupportGrant>>;
    /** POST /v1/jobs/{job_id}/support_grants/{grant_id}/end */
    end_support_grant(options: {
      params: { job_id: string; grant_id: string };
      signal?: AbortSignal;
    }): Promise<SupportGrant>;
  };
  search: {
    /** POST /v1/search */
    search(options: {
      payload: SearchInput;
      signal?: AbortSignal;
    }): Promise<SearchResults>;
  };
  credits: {
    /** GET /v1/credits */
    balance(options?: { signal?: AbortSignal }): Promise<CreditBalance>;
    /** GET /v1/credits/entries */
    list_entries(options?: {
      query?: { cursor?: string; limit?: string };
      signal?: AbortSignal;
    }): Promise<{ items: Array<CreditEntry>; next_cursor: string | null }>;
    /** GET /v1/credits/usage */
    list_usage(options?: {
      query?: {
        cursor?: string;
        limit?: string;
        project_id?: string;
        job_id?: string;
      };
      signal?: AbortSignal;
    }): Promise<{ items: Array<UsageRecord>; next_cursor: string | null }>;
  };
  billing: {
    /** POST /v1/billing/subscribe */
    take_team_plan(options?: { signal?: AbortSignal }): Promise<StripeHandOff>;
    /** POST /v1/billing/cancel */
    leave_team_plan(options?: { signal?: AbortSignal }): Promise<Organisation>;
    /** POST /v1/billing/credit_purchases */
    buy_credits(options?: { signal?: AbortSignal }): Promise<StripeHandOff>;
    /** POST /v1/billing/portal */
    open_portal(options?: { signal?: AbortSignal }): Promise<StripeHandOff>;
    /** GET /v1/billing/seats */
    list_seats(options?: { signal?: AbortSignal }): Promise<Array<Seat>>;
  };
  realtime: {
    /** POST /v1/realtime/tickets */
    create_ticket(options?: { signal?: AbortSignal }): Promise<RealtimeTicket>;
  };
};
export const routes = [
  ["me", "get", "GET", "/v1/me"],
  ["organisation", "get", "GET", "/v1/organisation"],
  ["organisation", "update", "PATCH", "/v1/organisation"],
  ["organisation", "delete", "DELETE", "/v1/organisation"],
  [
    "organisation",
    "cancel_deletion",
    "POST",
    "/v1/organisation/cancel_deletion",
  ],
  ["members", "list", "GET", "/v1/members"],
  ["members", "invite", "POST", "/v1/members/invitations"],
  ["members", "update", "PATCH", "/v1/members/{user_id}"],
  ["members", "remove", "DELETE", "/v1/members/{user_id}"],
  ["roles", "list", "GET", "/v1/roles"],
  ["roles", "create", "POST", "/v1/roles"],
  ["roles", "update", "PUT", "/v1/roles/{role_id}"],
  ["roles", "delete", "DELETE", "/v1/roles/{role_id}"],
  ["projects", "list", "GET", "/v1/projects"],
  ["projects", "create", "POST", "/v1/projects"],
  ["projects", "get", "GET", "/v1/projects/{project_id}"],
  ["projects", "update", "PATCH", "/v1/projects/{project_id}"],
  ["projects", "delete", "DELETE", "/v1/projects/{project_id}"],
  [
    "projects",
    "cancel_deletion",
    "POST",
    "/v1/projects/{project_id}/cancel_deletion",
  ],
  ["projects", "list_members", "GET", "/v1/projects/{project_id}/members"],
  [
    "projects",
    "set_member",
    "PUT",
    "/v1/projects/{project_id}/members/{user_id}",
  ],
  [
    "projects",
    "remove_member",
    "DELETE",
    "/v1/projects/{project_id}/members/{user_id}",
  ],
  ["api_keys", "access", "GET", "/v1/access"],
  ["api_keys", "list", "GET", "/v1/api_keys"],
  ["api_keys", "create", "POST", "/v1/api_keys"],
  ["api_keys", "revoke", "POST", "/v1/api_keys/{api_key_id}/revoke"],
  ["webhooks", "list", "GET", "/v1/webhooks"],
  ["webhooks", "create", "POST", "/v1/webhooks"],
  ["webhooks", "update", "PATCH", "/v1/webhooks/{webhook_id}"],
  ["webhooks", "delete", "DELETE", "/v1/webhooks/{webhook_id}"],
  [
    "webhooks",
    "rotate_secret",
    "POST",
    "/v1/webhooks/{webhook_id}/rotate_secret",
  ],
  ["audit", "list", "GET", "/v1/audit"],
  ["jobs", "index", "POST", "/v1/jobs/{job_id}/index"],
  ["jobs", "hint", "POST", "/v1/jobs/hint"],
  ["jobs", "create", "POST", "/v1/jobs"],
  ["jobs", "list", "GET", "/v1/jobs"],
  ["jobs", "get", "GET", "/v1/jobs/{job_id}"],
  ["jobs", "delete", "DELETE", "/v1/jobs/{job_id}"],
  ["jobs", "get_result", "GET", "/v1/jobs/{job_id}/result"],
  ["jobs", "list_downloads", "GET", "/v1/jobs/{job_id}/downloads"],
  ["jobs", "cancel", "POST", "/v1/jobs/{job_id}/cancel"],
  ["jobs", "retry", "POST", "/v1/jobs/{job_id}/retry"],
  ["jobs", "delete_many", "POST", "/v1/jobs/bulk-delete"],
  ["jobs", "grant_support", "POST", "/v1/jobs/{job_id}/support_grants"],
  ["jobs", "list_support_grants", "GET", "/v1/jobs/{job_id}/support_grants"],
  [
    "jobs",
    "end_support_grant",
    "POST",
    "/v1/jobs/{job_id}/support_grants/{grant_id}/end",
  ],
  ["search", "search", "POST", "/v1/search"],
  ["credits", "balance", "GET", "/v1/credits"],
  ["credits", "list_entries", "GET", "/v1/credits/entries"],
  ["credits", "list_usage", "GET", "/v1/credits/usage"],
  ["billing", "take_team_plan", "POST", "/v1/billing/subscribe"],
  ["billing", "leave_team_plan", "POST", "/v1/billing/cancel"],
  ["billing", "buy_credits", "POST", "/v1/billing/credit_purchases"],
  ["billing", "open_portal", "POST", "/v1/billing/portal"],
  ["billing", "list_seats", "GET", "/v1/billing/seats"],
  ["realtime", "create_ticket", "POST", "/v1/realtime/tickets"],
] as const;
export const paged = [
  ["members", "list", "iterate"],
  ["projects", "list", "iterate"],
  ["api_keys", "list", "iterate"],
  ["audit", "list", "iterate"],
  ["jobs", "list", "iterate"],
  ["credits", "list_entries", "iterate_entries"],
  ["credits", "list_usage", "iterate_usage"],
] as const;
