// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiError } from "effect/http-api";
import { Id } from "./ids.js";
import { WebhookUrlRefusal } from "./webhooks.js";
export const ErrorCode = Schema.Literals([
  "invalid_request",
  "unauthenticated",
  "permission_denied",
  "organisation_suspended",
  "organisation_being_deleted",
  "fresh_sign_in_required",
  "not_found",
  "last_owner",
  "already_member",
  "directory_managed",
  "built_in_role",
  "role_in_use",
  "role_name_taken",
  "jobs_would_be_deleted",
  "wrong_job_status",
  "insufficient_credits",
  "team_plan_required",
  "already_on_team_plan",
  "no_billing_account",
  "already_indexed",
  "webhook_url_refused",
  "webhook_limit_reached",
  "grant_length_not_allowed",
  "content_deleted",
  "idempotency_key_reused",
  "rate_limited",
  "internal_error",
  "unavailable",
]);
export type ErrorCode = typeof ErrorCode.Type;
export const errorStatus = {
  invalid_request: { status: 400, title: "The request is not valid" },
  unauthenticated: { status: 401, title: "The request is not signed in" },
  permission_denied: { status: 403, title: "The caller may not do this" },
  organisation_suspended: {
    status: 403,
    title: "The organisation is suspended",
  },
  organisation_being_deleted: {
    status: 403,
    title: "The organisation is being deleted",
  },
  fresh_sign_in_required: { status: 401, title: "Sign in again to do this" },
  not_found: { status: 404, title: "Not found" },
  last_owner: { status: 409, title: "The organisation must keep an owner" },
  already_member: { status: 409, title: "The person is a member already" },
  directory_managed: {
    status: 409,
    title: "The membership is managed by a directory",
  },
  built_in_role: { status: 409, title: "A built-in role cannot be changed" },
  role_in_use: { status: 409, title: "Members still hold this role" },
  role_name_taken: { status: 409, title: "Another role has this name" },
  jobs_would_be_deleted: { status: 409, title: "Fewer days would delete jobs" },
  wrong_job_status: {
    status: 409,
    title: "The job's status does not allow this",
  },
  insufficient_credits: { status: 402, title: "There are not enough credits" },
  team_plan_required: { status: 403, title: "This needs the team plan" },
  already_on_team_plan: {
    status: 409,
    title: "The organisation is on the team plan already",
  },
  no_billing_account: {
    status: 409,
    title: "The organisation has no billing account yet",
  },
  already_indexed: { status: 409, title: "The document is already indexed" },
  webhook_url_refused: { status: 400, title: "The webhook's URL is refused" },
  webhook_limit_reached: {
    status: 409,
    title: "The organisation has as many webhooks as it may",
  },
  grant_length_not_allowed: {
    status: 422,
    title: "A grant cannot last for that time",
  },
  content_deleted: { status: 410, title: "The job's content is deleted" },
  idempotency_key_reused: {
    status: 422,
    title: "The idempotency key was used for a different request",
  },
  rate_limited: { status: 429, title: "Too many requests" },
  internal_error: { status: 500, title: "Something went wrong on our side" },
  unavailable: { status: 503, title: "The service cannot do this now" },
} as const satisfies {
  readonly [Code in ErrorCode]: {
    readonly status: number;
    readonly title: string;
  };
};
const problemTypeBase = "https://api.felixresearch.com/problems/";
const problemType = <const Code extends ErrorCode>(code: Code) =>
  `${problemTypeBase}${code}` as const;
const problemFields = { detail: Schema.String, request_id: Id };
const problem = <const Code extends ErrorCode>(code: Code) =>
  [
    { type: problemType(code), ...errorStatus[code] },
    { code: Schema.Literal(code), ...problemFields },
  ] as const;
export class InvalidRequest extends HttpApiError.Problem<InvalidRequest>()(
  "InvalidRequest",
  ...problem("invalid_request"),
) {}
export class Unauthenticated extends HttpApiError.Problem<Unauthenticated>()(
  "Unauthenticated",
  ...problem("unauthenticated"),
) {}
export class PermissionDenied extends HttpApiError.Problem<PermissionDenied>()(
  "PermissionDenied",
  ...problem("permission_denied"),
) {}
export class OrganisationSuspended extends HttpApiError.Problem<OrganisationSuspended>()(
  "OrganisationSuspended",
  ...problem("organisation_suspended"),
) {}
export class OrganisationBeingDeleted extends HttpApiError.Problem<OrganisationBeingDeleted>()(
  "OrganisationBeingDeleted",
  ...problem("organisation_being_deleted"),
) {}
export class FreshSignInRequired extends HttpApiError.Problem<FreshSignInRequired>()(
  "FreshSignInRequired",
  ...problem("fresh_sign_in_required"),
) {}
export class NotFound extends HttpApiError.Problem<NotFound>()(
  "NotFound",
  ...problem("not_found"),
) {}
export class AlreadyOnTeamPlan extends HttpApiError.Problem<AlreadyOnTeamPlan>()(
  "AlreadyOnTeamPlan",
  ...problem("already_on_team_plan"),
) {}
export class NoBillingAccount extends HttpApiError.Problem<NoBillingAccount>()(
  "NoBillingAccount",
  ...problem("no_billing_account"),
) {}
export class LastOwner extends HttpApiError.Problem<LastOwner>()(
  "LastOwner",
  ...problem("last_owner"),
) {}
export class AlreadyMember extends HttpApiError.Problem<AlreadyMember>()(
  "AlreadyMember",
  ...problem("already_member"),
) {}
export class DirectoryManaged extends HttpApiError.Problem<DirectoryManaged>()(
  "DirectoryManaged",
  ...problem("directory_managed"),
) {}
export class BuiltInRoleUnchangeable extends HttpApiError.Problem<BuiltInRoleUnchangeable>()(
  "BuiltInRoleUnchangeable",
  ...problem("built_in_role"),
) {}
export class RoleInUse extends HttpApiError.Problem<RoleInUse>()(
  "RoleInUse",
  ...problem("role_in_use"),
) {}
export class RoleNameTaken extends HttpApiError.Problem<RoleNameTaken>()(
  "RoleNameTaken",
  ...problem("role_name_taken"),
) {}
const [jobsWouldBeDeleted, jobsWouldBeDeletedFields] = problem(
  "jobs_would_be_deleted",
);
export class JobsWouldBeDeleted extends HttpApiError.Problem<JobsWouldBeDeleted>()(
  "JobsWouldBeDeleted",
  jobsWouldBeDeleted,
  {
    ...jobsWouldBeDeletedFields,
    jobs: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  },
) {}
export class WrongJobStatus extends HttpApiError.Problem<WrongJobStatus>()(
  "WrongJobStatus",
  ...problem("wrong_job_status"),
) {}
export class InsufficientCredits extends HttpApiError.Problem<InsufficientCredits>()(
  "InsufficientCredits",
  ...problem("insufficient_credits"),
) {}
export class TeamPlanRequired extends HttpApiError.Problem<TeamPlanRequired>()(
  "TeamPlanRequired",
  ...problem("team_plan_required"),
) {}
export class AlreadyIndexed extends HttpApiError.Problem<AlreadyIndexed>()(
  "AlreadyIndexed",
  ...problem("already_indexed"),
) {}
const [webhookUrlRefused, webhookUrlRefusedFields] = problem(
  "webhook_url_refused",
);
export class WebhookUrlRefused extends HttpApiError.Problem<WebhookUrlRefused>()(
  "WebhookUrlRefused",
  webhookUrlRefused,
  { ...webhookUrlRefusedFields, reason: WebhookUrlRefusal },
) {}
export class WebhookLimitReached extends HttpApiError.Problem<WebhookLimitReached>()(
  "WebhookLimitReached",
  ...problem("webhook_limit_reached"),
) {}
export class GrantLengthNotAllowed extends HttpApiError.Problem<GrantLengthNotAllowed>()(
  "GrantLengthNotAllowed",
  ...problem("grant_length_not_allowed"),
) {}
export class ContentDeleted extends HttpApiError.Problem<ContentDeleted>()(
  "ContentDeleted",
  ...problem("content_deleted"),
) {}
export class IdempotencyKeyReused extends HttpApiError.Problem<IdempotencyKeyReused>()(
  "IdempotencyKeyReused",
  ...problem("idempotency_key_reused"),
) {}
const [rateLimited, rateLimitedFields] = problem("rate_limited");
export class RateLimited extends HttpApiError.Problem<RateLimited>()(
  "RateLimited",
  rateLimited,
  {
    ...rateLimitedFields,
    retry_after: Schema.optionalKey(
      Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
    ),
  },
) {}
export class InternalError extends HttpApiError.Problem<InternalError>()(
  "InternalError",
  ...problem("internal_error"),
) {}
export class Unavailable extends HttpApiError.Problem<Unavailable>()(
  "Unavailable",
  ...problem("unavailable"),
) {}
