"""Generated from the public API. Wire amounts and timestamps remain strings."""

from __future__ import annotations

from typing import Literal, NotRequired, TypeAlias, TypedDict


class UnavailableEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["unavailable"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/unavailable"]
    status: NotRequired[Literal[503]]
    title: NotRequired[Literal["The service cannot do this now"]]

class InternalErrorEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["internal_error"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/internal_error"]
    status: NotRequired[Literal[500]]
    title: NotRequired[Literal["Something went wrong on our side"]]

class RateLimitedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["rate_limited"]
    request_id: str
    retry_after: NotRequired[int]
    type: Literal["https://api.felixresearch.com/problems/rate_limited"]
    status: NotRequired[Literal[429]]
    title: NotRequired[Literal["Too many requests"]]

class OrganisationBeingDeletedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["organisation_being_deleted"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/organisation_being_deleted"]
    status: NotRequired[Literal[403]]
    title: NotRequired[Literal["The organisation is being deleted"]]

class PermissionDeniedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["permission_denied"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/permission_denied"]
    status: NotRequired[Literal[403]]
    title: NotRequired[Literal["The caller may not do this"]]

class UnauthenticatedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["unauthenticated"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/unauthenticated"]
    status: NotRequired[Literal[401]]
    title: NotRequired[Literal["The request is not signed in"]]

class InvalidRequestEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["invalid_request"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/invalid_request"]
    status: NotRequired[Literal[400]]
    title: NotRequired[Literal["The request is not valid"]]

class RealtimeTicket(TypedDict):
    ticket: str
    expires_at: str

class TeamPlanRequiredEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["team_plan_required"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/team_plan_required"]
    status: NotRequired[Literal[403]]
    title: NotRequired[Literal["This needs the team plan"]]

class Seat(TypedDict):
    id: str
    user_id: str | None
    monthly_credits: str

class NoBillingAccountEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["no_billing_account"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/no_billing_account"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The organisation has no billing account yet"]]

class StripeHandOff(TypedDict):
    url: str

class FreshSignInRequiredEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["fresh_sign_in_required"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/fresh_sign_in_required"]
    status: NotRequired[Literal[401]]
    title: NotRequired[Literal["Sign in again to do this"]]

class Organisation(TypedDict):
    id: str
    name: str | None
    plan: Literal["individual", "team"]
    retention_days: int
    credit_warning_percent: int
    left_team_plan_at: str | None
    suspension_reason: str | None
    erase_after: str | None

class AlreadyOnTeamPlanEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["already_on_team_plan"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/already_on_team_plan"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The organisation is on the team plan already"]]

class UsageRecord(TypedDict):
    id: str
    job_id: str
    run: int
    project_id: str
    kind: Literal["ocr", "embedding", "indexing"]
    model: Literal["felix-ocr-1", "felix-embed-1"]
    outcome: Literal["completed", "completed_with_errors", "failed", "cancelled"]
    pages: int
    failed_pages: int
    tokens: int
    user_id: str
    api_key_id: str | None
    credits_charged: str
    started_at: str
    ended_at: str

class CreditEntry(TypedDict):
    id: str
    kind: Literal["grant", "monthly", "purchase", "transfer"]
    amount: str
    seat_id: str | None
    from_seat_id: str | None
    user_id: str | None
    created_at: str

class CreditBalance(TypedDict):
    shared: str
    own: str | None

class NotFoundEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["not_found"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/not_found"]
    status: NotRequired[Literal[404]]
    title: NotRequired[Literal["Not found"]]

class SearchResults(TypedDict):
    searched_by: Literal["keywords"]
    results: list[SearchResult]

class SearchResult(TypedDict):
    job_id: str
    project_id: str
    page: int
    position: int
    kind: Literal["heading", "paragraph", "list_item", "table", "figure"]
    chart: NotRequired[Literal[True]]
    text: str

class SearchInput(TypedDict):
    query: str
    project_id: NotRequired[str]
    except_project_id: NotRequired[str]
    limit: NotRequired[int]

class SupportGrant(TypedDict):
    id: str
    job_id: str
    granted_by: str
    expires_at: str
    ended_at: str | None
    created_at: str

class ContentDeletedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["content_deleted"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/content_deleted"]
    status: NotRequired[Literal[410]]
    title: NotRequired[Literal["The job's content is deleted"]]

class WrongJobStatusEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["wrong_job_status"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/wrong_job_status"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The job's status does not allow this"]]

class GrantLengthNotAllowedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["grant_length_not_allowed"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/grant_length_not_allowed"]
    status: NotRequired[Literal[422]]
    title: NotRequired[Literal["A grant cannot last for that time"]]

class JobDeletion(TypedDict):
    job_ids: list[str]

class InsufficientCreditsEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["insufficient_credits"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/insufficient_credits"]
    status: NotRequired[Literal[402]]
    title: NotRequired[Literal["There are not enough credits"]]

class OrganisationSuspendedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["organisation_suspended"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/organisation_suspended"]
    status: NotRequired[Literal[403]]
    title: NotRequired[Literal["The organisation is suspended"]]

class Job(TypedDict):
    id: str
    kind: Literal["ocr", "embedding", "indexing"]
    project_id: str
    model: Literal["felix-ocr-1", "felix-embed-1"]
    status: Literal["awaiting_upload", "checking", "queued", "running", "refused", "expired", "completed", "completed_with_errors", "failed", "cancelled"]
    status_reason: Literal["insufficient_credits", "unsupported_type", "encrypted", "unreadable", "empty", "empty_line", "line_too_long", "too_many_lines", "too_many_pages", "page_not_in_file", "every_page_failed", "indexing_failed", "source_unavailable", "stalled", "check_failed"] | None
    status_page: int | None
    run: int
    file_name: str | None
    file_bytes: int | None
    media_type: Literal["application/pdf", "image/png", "image/jpeg", "image/tiff", "image/heic"] | None
    pages: str | None
    part_count: int | None
    parts_done: int
    searchable_run: int | None
    source_job_id: str | None
    created_by: str
    api_key_id: str | None
    created_at: str
    run_started_at: str | None
    ended_at: str | None
    delete_after: str | None

class JobDownload(TypedDict):
    run: int | None
    file: Literal["source", "document_json", "document_md", "vectors"]
    url: str
    expires_at: str

class IdempotencyKeyReusedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["idempotency_key_reused"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/idempotency_key_reused"]
    status: NotRequired[Literal[422]]
    title: NotRequired[Literal["The idempotency key was used for a different request"]]

class NewJob(TypedDict):
    job: Job
    upload: UploadForm | None

class UploadForm(TypedDict):
    url: str
    fields: dict[str,str]
    max_bytes: int
    expires_at: str

class JobInputVariant1(TypedDict):
    kind: Literal["ocr"]
    project_id: str
    idempotency_key: str
    model: Literal["felix-ocr-1"]
    file_name: str
    pages: NotRequired[str]

class JobInputVariant2(TypedDict):
    kind: Literal["embedding"]
    project_id: str
    idempotency_key: str
    model: Literal["felix-embed-1"]
    file_name: str

JobInput: TypeAlias = JobInputVariant1 | JobInputVariant2

class JobHint(TypedDict):
    project_id: str
    kind: Literal["ocr", "embedding"]

class AlreadyIndexedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["already_indexed"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/already_indexed"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The document is already indexed"]]

class AuditEntry(TypedDict):
    id: str
    created_at: str
    actor: AuditActor
    action: str
    target_kind: str | None
    target_id: str | None
    ip_address: str | None
    detail: object | None

class AuditActorVariant1(TypedDict):
    kind: Literal["member"]
    user_id: str

class AuditActorVariant2(TypedDict):
    kind: Literal["api_key"]
    api_key_id: str

class AuditActorVariant3(TypedDict):
    kind: Literal["staff", "service"]

AuditActor: TypeAlias = AuditActorVariant1 | AuditActorVariant2 | AuditActorVariant3

class WebhookSigningSecret(TypedDict):
    signing_secret: str

class WebhookUrlRefusedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["webhook_url_refused"]
    request_id: str
    reason: Literal["unparsable", "not_https", "credentials", "port", "ip_literal", "local_name"]
    type: Literal["https://api.felixresearch.com/problems/webhook_url_refused"]
    status: NotRequired[Literal[400]]
    title: NotRequired[Literal["The webhook's URL is refused"]]

class Webhook(TypedDict):
    id: str
    url: str
    name: str | None
    progress_events: bool
    failing_since: str | None
    disabled_at: str | None
    created_at: str

class WebhookUpdate(TypedDict):
    url: NotRequired[str]
    name: NotRequired[str | None]
    progress_events: NotRequired[bool]
    enabled: NotRequired[bool]

class WebhookLimitReachedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["webhook_limit_reached"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/webhook_limit_reached"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The organisation has as many webhooks as it may"]]

class NewWebhook(TypedDict):
    id: str
    url: str
    name: str | None
    progress_events: bool
    failing_since: str | None
    disabled_at: str | None
    created_at: str
    signing_secret: str

class WebhookInput(TypedDict):
    url: str
    name: NotRequired[str | None]
    progress_events: NotRequired[bool]

class ApiKey(TypedDict):
    id: str
    name: str
    prefix: str
    scopes: list[Literal["ocr", "embed", "index", "search", "members:write", "webhooks:write"]]
    projects: list[ApiKeyProject]
    created_by: str
    expires_at: str | None
    last_used_at: str | None
    revoked_at: str | None
    created_at: str

class ApiKeyProject(TypedDict):
    project_id: str
    role: Literal["view", "contribute", "manage"]

class NewApiKey(TypedDict):
    id: str
    name: str
    prefix: str
    scopes: list[Literal["ocr", "embed", "index", "search", "members:write", "webhooks:write"]]
    projects: list[ApiKeyProject]
    created_by: str
    expires_at: str | None
    last_used_at: str | None
    revoked_at: str | None
    created_at: str
    value: str

class ApiKeyInput(TypedDict):
    name: str
    scopes: list[Literal["ocr", "embed", "index", "search", "members:write", "webhooks:write"]]
    projects: list[ApiKeyProject]
    expires_at: NotRequired[str]

class ProjectMember(TypedDict):
    user_id: str
    email: str
    first_name: str | None
    last_name: str | None
    role: Literal["view", "contribute", "manage"]

class ProjectMemberInput(TypedDict):
    role: Literal["view", "contribute", "manage"]

class Project(TypedDict):
    id: str
    name: str
    shared_role: Literal["view", "contribute", "manage"] | None
    caller_role: Literal["view", "contribute", "manage"]
    grantable_role: Literal["view", "contribute", "manage"] | None
    erase_after: str | None
    created_at: str

class ProjectUpdate(TypedDict):
    name: NotRequired[str]
    shared_role: NotRequired[Literal["view", "contribute", "manage"] | None]

class ProjectInput(TypedDict):
    name: str

class RoleInUseEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["role_in_use"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/role_in_use"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["Members still hold this role"]]

class BuiltInRoleUnchangeableEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["built_in_role"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/built_in_role"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["A built-in role cannot be changed"]]

class LastOwnerEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["last_owner"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/last_owner"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The organisation must keep an owner"]]

class RoleNameTakenEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["role_name_taken"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/role_name_taken"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["Another role has this name"]]

class Role(TypedDict):
    id: str
    name: str
    built_in: bool
    permissions: list[Literal["jobs:run", "projects:create", "members:read", "usage:read", "keys:create-own", "jobs:read-all", "jobs:manage-all", "projects:manage-all", "keys:manage-all", "members:manage", "roles:manage", "webhooks:manage", "audit:read", "support:grant-access", "organisation:settings", "billing:manage", "organisation:own"]]

class RoleInput(TypedDict):
    name: str
    permissions: list[Literal["jobs:run", "projects:create", "members:read", "usage:read", "keys:create-own", "jobs:read-all", "jobs:manage-all", "projects:manage-all", "keys:manage-all", "members:manage", "roles:manage", "webhooks:manage", "audit:read", "support:grant-access", "organisation:settings", "billing:manage", "organisation:own"]]

class DirectoryManagedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["directory_managed"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/directory_managed"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The membership is managed by a directory"]]

class Member(TypedDict):
    user_id: str
    email: str
    first_name: str | None
    last_name: str | None
    role_id: str
    joined_at: str

class MemberUpdate(TypedDict):
    role_id: str

class AlreadyMemberEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["already_member"]
    request_id: str
    type: Literal["https://api.felixresearch.com/problems/already_member"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["The person is a member already"]]

class Invitation(TypedDict):
    email: str
    role_id: str

class JobsWouldBeDeletedEncoded(TypedDict):
    detail: str
    instance: NotRequired[str]
    code: Literal["jobs_would_be_deleted"]
    request_id: str
    jobs: int
    type: Literal["https://api.felixresearch.com/problems/jobs_would_be_deleted"]
    status: NotRequired[Literal[409]]
    title: NotRequired[Literal["Fewer days would delete jobs"]]

class OrganisationSettings(TypedDict):
    name: NotRequired[str]
    retention_days: NotRequired[int]
    credit_warning_percent: NotRequired[int]
    confirm_jobs_deleted: NotRequired[int]

class MeUser(TypedDict):
    id: str
    email: str
    first_name: str | None
    last_name: str | None

class MeOrganisation(TypedDict):
    id: str
    name: str | None
    plan: Literal["individual", "team"]

class Me(TypedDict):
    user: MeUser
    organisation: MeOrganisation
    role_id: str
    role_name: str
    permissions: list[Literal["jobs:run", "projects:create", "members:read", "usage:read", "keys:create-own", "jobs:read-all", "jobs:manage-all", "projects:manage-all", "keys:manage-all", "members:manage", "roles:manage", "webhooks:manage", "audit:read", "support:grant-access", "organisation:settings", "billing:manage", "organisation:own"]]

class BlockVariant1Box(TypedDict):
    left: float
    top: float
    right: float
    bottom: float

class BlockVariant1(TypedDict):
    kind: Literal["heading"]
    page: int
    position: int
    box: BlockVariant1Box
    text: str
    level: Literal[1, 2]

class BlockVariant2Box(TypedDict):
    left: float
    top: float
    right: float
    bottom: float

class BlockVariant2(TypedDict):
    kind: Literal["paragraph", "list_item"]
    page: int
    position: int
    box: BlockVariant2Box
    text: str

class BlockVariant3Box(TypedDict):
    left: float
    top: float
    right: float
    bottom: float

class BlockVariant3CellsItem(TypedDict):
    row: int
    column: int
    row_span: int
    column_span: int
    text: str

class BlockVariant3(TypedDict):
    kind: Literal["table"]
    page: int
    position: int
    box: BlockVariant3Box
    text: str
    cells: list[BlockVariant3CellsItem]

class BlockVariant4Box(TypedDict):
    left: float
    top: float
    right: float
    bottom: float

class BlockVariant4(TypedDict):
    kind: Literal["figure"]
    page: int
    position: int
    box: BlockVariant4Box
    text: str
    chart: NotRequired[Literal[True]]
    caption: str | None

Block: TypeAlias = BlockVariant1 | BlockVariant2 | BlockVariant3 | BlockVariant4

class Page(TypedDict):
    page: int
    blocks: list[Block]

class FailedPage(TypedDict):
    page: int
    reason: Literal["no_gpu", "place_lapsed", "unreadable", "model_failed", "result_invalid"]

class Document(TypedDict):
    pages: list[Page]
    failed: list[FailedPage]

class EmbeddingDocumentMissingItem(TypedDict):
    first_line: int
    line_count: int
    reason: Literal["no_gpu", "place_lapsed", "unreadable", "model_failed", "result_invalid"] | None

class EmbeddingDocument(TypedDict):
    model: Literal["felix-embed-1"]
    dimensions: int
    line_count: int
    missing: list[EmbeddingDocumentMissingItem]

class WebhookEventVariant1Data(TypedDict):
    job_id: str
    outcome: Literal["refused", "completed", "completed_with_errors", "failed", "cancelled"]

class WebhookEventVariant1(TypedDict):
    type: Literal["job.ended"]
    timestamp: str
    data: WebhookEventVariant1Data

class WebhookEventVariant2Data(TypedDict):
    job_id: str
    percent: Literal[25, 50, 75]

class WebhookEventVariant2(TypedDict):
    type: Literal["job.progress"]
    timestamp: str
    data: WebhookEventVariant2Data

WebhookEvent: TypeAlias = WebhookEventVariant1 | WebhookEventVariant2

Problem: TypeAlias = UnavailableEncoded | InternalErrorEncoded | RateLimitedEncoded | OrganisationBeingDeletedEncoded | PermissionDeniedEncoded | UnauthenticatedEncoded | InvalidRequestEncoded | TeamPlanRequiredEncoded | NoBillingAccountEncoded | FreshSignInRequiredEncoded | AlreadyOnTeamPlanEncoded | NotFoundEncoded | ContentDeletedEncoded | WrongJobStatusEncoded | GrantLengthNotAllowedEncoded | InsufficientCreditsEncoded | OrganisationSuspendedEncoded | IdempotencyKeyReusedEncoded | AlreadyIndexedEncoded | WebhookUrlRefusedEncoded | WebhookLimitReachedEncoded | RoleInUseEncoded | BuiltInRoleUnchangeableEncoded | LastOwnerEncoded | RoleNameTakenEncoded | DirectoryManagedEncoded | AlreadyMemberEncoded | JobsWouldBeDeletedEncoded

ACTIVE_STATUSES = ("awaiting_upload", "checking", "queued", "running")

ENDED_OUTCOMES = ("refused", "completed", "completed_with_errors", "failed", "cancelled")

PROGRESS_PERCENTS = (25, 50, 75)

class MembersListQuery(TypedDict):
    cursor: NotRequired[str]
    limit: NotRequired[str]

class MembersListResponse(TypedDict):
    items: list[Member]
    next_cursor: str | None

class MembersUpdateParams(TypedDict):
    user_id: str

class MembersRemoveParams(TypedDict):
    user_id: str

class RolesUpdateParams(TypedDict):
    role_id: str

class RolesDeleteParams(TypedDict):
    role_id: str

class ProjectsListQuery(TypedDict):
    cursor: NotRequired[str]
    limit: NotRequired[str]
    being_deleted: NotRequired[Literal["true"]]

class ProjectsListResponse(TypedDict):
    items: list[Project]
    next_cursor: str | None

class ProjectsGetParams(TypedDict):
    project_id: str

class ProjectsUpdateParams(TypedDict):
    project_id: str

class ProjectsDeleteParams(TypedDict):
    project_id: str

class ProjectsCancelDeletionParams(TypedDict):
    project_id: str

class ProjectsListMembersParams(TypedDict):
    project_id: str

class ProjectsSetMemberParams(TypedDict):
    project_id: str
    user_id: str

class ProjectsRemoveMemberParams(TypedDict):
    project_id: str
    user_id: str

class ApiKeysAccessResponseProjectsItem(TypedDict):
    project_id: str
    role: Literal["view", "contribute", "manage"]
    name: str

class ApiKeysAccessResponse(TypedDict):
    scopes: list[Literal["ocr", "embed", "index", "search", "members:write", "webhooks:write"]]
    projects: list[ApiKeysAccessResponseProjectsItem]

class ApiKeysListQuery(TypedDict):
    cursor: NotRequired[str]
    limit: NotRequired[str]
    created_by: NotRequired[str]
    active: NotRequired[Literal["true"]]

class ApiKeysListResponse(TypedDict):
    items: list[ApiKey]
    next_cursor: str | None

class ApiKeysRevokeParams(TypedDict):
    api_key_id: str

class WebhooksUpdateParams(TypedDict):
    webhook_id: str

class WebhooksDeleteParams(TypedDict):
    webhook_id: str

class WebhooksRotateSecretParams(TypedDict):
    webhook_id: str

class AuditListQuery(TypedDict):
    cursor: NotRequired[str]
    limit: NotRequired[str]

class AuditListResponse(TypedDict):
    items: list[AuditEntry]
    next_cursor: str | None

class JobsIndexParams(TypedDict):
    job_id: str

class JobsIndexPayload(TypedDict):
    idempotency_key: str

class JobsIndexResponse(TypedDict):
    id: str

class JobsListQuery(TypedDict):
    cursor: NotRequired[str]
    limit: NotRequired[str]
    project_id: NotRequired[str]

class JobsListResponse(TypedDict):
    items: list[Job]
    next_cursor: str | None

class JobsGetParams(TypedDict):
    job_id: str

class JobsDeleteParams(TypedDict):
    job_id: str

class JobsGetResultParams(TypedDict):
    job_id: str

class JobsGetResultQuery(TypedDict):
    output: NotRequired[Literal["json", "markdown", "vectors"]]

class JobsGetResultResponse(TypedDict):
    body: Job | None
    headers: dict[str, str]

class JobsListDownloadsParams(TypedDict):
    job_id: str

class JobsCancelParams(TypedDict):
    job_id: str

class JobsRetryParams(TypedDict):
    job_id: str

class JobsGrantSupportParams(TypedDict):
    job_id: str

class JobsGrantSupportPayload(TypedDict):
    length_seconds: int

class JobsListSupportGrantsParams(TypedDict):
    job_id: str

class JobsEndSupportGrantParams(TypedDict):
    job_id: str
    grant_id: str

class CreditsListEntriesQuery(TypedDict):
    cursor: NotRequired[str]
    limit: NotRequired[str]

class CreditsListEntriesResponse(TypedDict):
    items: list[CreditEntry]
    next_cursor: str | None

class CreditsListUsageQuery(TypedDict):
    cursor: NotRequired[str]
    limit: NotRequired[str]
    project_id: NotRequired[str]
    job_id: NotRequired[str]

class CreditsListUsageResponse(TypedDict):
    items: list[UsageRecord]
    next_cursor: str | None
