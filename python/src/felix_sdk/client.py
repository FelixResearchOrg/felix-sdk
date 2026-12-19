"""Generated public operations. Transport lives in _http.py."""

from __future__ import annotations

import builtins
from collections.abc import Iterator
from typing import Literal, Unpack, cast

from . import types as t
from ._http import Transport
from ._results import JobReads
from ._submission import JobSubmission


class _Group:
    """Operations sharing the client transport."""
    def __init__(self, transport: Transport) -> None:
        self._transport = transport

class Me(_Group):
    def get(self) -> t.Me:
        """GET /v1/me"""
        return cast(t.Me, self._transport.request("GET", "/v1/me"))

class Organisation(_Group):
    def get(self) -> t.Organisation:
        """GET /v1/organisation"""
        return cast(t.Organisation, self._transport.request("GET", "/v1/organisation"))

    def update(self, *, payload: t.OrganisationSettings) -> t.Organisation:
        """PATCH /v1/organisation"""
        return cast(t.Organisation, self._transport.request("PATCH", "/v1/organisation", payload=payload))

    def delete(self) -> t.Organisation:
        """DELETE /v1/organisation"""
        return cast(t.Organisation, self._transport.request("DELETE", "/v1/organisation"))

    def cancel_deletion(self) -> t.Organisation:
        """POST /v1/organisation/cancel_deletion"""
        return cast(t.Organisation, self._transport.request("POST", "/v1/organisation/cancel_deletion"))

class Members(_Group):
    def list(self, *, query: t.MembersListQuery | None = None) -> t.MembersListResponse:
        """GET /v1/members"""
        return cast(t.MembersListResponse, self._transport.request("GET", "/v1/members", query=query))

    def iterate(self, *, limit: int = 50, cursor: str | None = None) -> Iterator[t.Member]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/members", limit, cursor=cursor)

    def invite(self, *, payload: t.Invitation) -> None:
        """POST /v1/members/invitations"""
        self._transport.request("POST", "/v1/members/invitations", payload=payload)

    def update(self, *, params: t.MembersUpdateParams, payload: t.MemberUpdate) -> t.Member:
        """PATCH /v1/members/{user_id}"""
        return cast(t.Member, self._transport.request("PATCH", "/v1/members/{user_id}", params=params, payload=payload))

    def remove(self, *, params: t.MembersRemoveParams) -> None:
        """DELETE /v1/members/{user_id}"""
        self._transport.request("DELETE", "/v1/members/{user_id}", params=params)

class Roles(_Group):
    def list(self) -> builtins.list[t.Role]:
        """GET /v1/roles"""
        return cast(builtins.list[t.Role], self._transport.request("GET", "/v1/roles"))

    def create(self, *, payload: t.RoleInput) -> t.Role:
        """POST /v1/roles"""
        return cast(t.Role, self._transport.request("POST", "/v1/roles", payload=payload))

    def update(self, *, params: t.RolesUpdateParams, payload: t.RoleInput) -> t.Role:
        """PUT /v1/roles/{role_id}"""
        return cast(t.Role, self._transport.request("PUT", "/v1/roles/{role_id}", params=params, payload=payload))

    def delete(self, *, params: t.RolesDeleteParams) -> None:
        """DELETE /v1/roles/{role_id}"""
        self._transport.request("DELETE", "/v1/roles/{role_id}", params=params)

class Projects(_Group):
    def list(self, *, query: t.ProjectsListQuery | None = None) -> t.ProjectsListResponse:
        """GET /v1/projects"""
        return cast(t.ProjectsListResponse, self._transport.request("GET", "/v1/projects", query=query))

    def iterate(self, *, limit: int = 50, cursor: str | None = None, being_deleted: Literal["true"] | None = None) -> Iterator[t.Project]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/projects", limit, cursor=cursor, being_deleted=being_deleted)

    def create(self, *, payload: t.ProjectInput) -> t.Project:
        """POST /v1/projects"""
        return cast(t.Project, self._transport.request("POST", "/v1/projects", payload=payload))

    def get(self, *, params: t.ProjectsGetParams) -> t.Project:
        """GET /v1/projects/{project_id}"""
        return cast(t.Project, self._transport.request("GET", "/v1/projects/{project_id}", params=params))

    def update(self, *, params: t.ProjectsUpdateParams, payload: t.ProjectUpdate) -> t.Project:
        """PATCH /v1/projects/{project_id}"""
        return cast(t.Project, self._transport.request("PATCH", "/v1/projects/{project_id}", params=params, payload=payload))

    def delete(self, *, params: t.ProjectsDeleteParams) -> t.Project:
        """DELETE /v1/projects/{project_id}"""
        return cast(t.Project, self._transport.request("DELETE", "/v1/projects/{project_id}", params=params))

    def cancel_deletion(self, *, params: t.ProjectsCancelDeletionParams) -> t.Project:
        """POST /v1/projects/{project_id}/cancel_deletion"""
        return cast(t.Project, self._transport.request("POST", "/v1/projects/{project_id}/cancel_deletion", params=params))

    def list_members(self, *, params: t.ProjectsListMembersParams) -> builtins.list[t.ProjectMember]:
        """GET /v1/projects/{project_id}/members"""
        return cast(builtins.list[t.ProjectMember], self._transport.request("GET", "/v1/projects/{project_id}/members", params=params))

    def set_member(self, *, params: t.ProjectsSetMemberParams, payload: t.ProjectMemberInput) -> t.ProjectMember:
        """PUT /v1/projects/{project_id}/members/{user_id}"""
        return cast(t.ProjectMember, self._transport.request("PUT", "/v1/projects/{project_id}/members/{user_id}", params=params, payload=payload))

    def remove_member(self, *, params: t.ProjectsRemoveMemberParams) -> None:
        """DELETE /v1/projects/{project_id}/members/{user_id}"""
        self._transport.request("DELETE", "/v1/projects/{project_id}/members/{user_id}", params=params)

class ApiKeys(_Group):
    def access(self) -> t.ApiKeysAccessResponse:
        """GET /v1/access"""
        return cast(t.ApiKeysAccessResponse, self._transport.request("GET", "/v1/access"))

    def list(self, *, query: t.ApiKeysListQuery | None = None) -> t.ApiKeysListResponse:
        """GET /v1/api_keys"""
        return cast(t.ApiKeysListResponse, self._transport.request("GET", "/v1/api_keys", query=query))

    def iterate(self, *, limit: int = 50, cursor: str | None = None, created_by: str | None = None, active: Literal["true"] | None = None) -> Iterator[t.ApiKey]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/api_keys", limit, cursor=cursor, created_by=created_by, active=active)

    def create(self, *, payload: t.ApiKeyInput) -> t.NewApiKey:
        """POST /v1/api_keys"""
        return cast(t.NewApiKey, self._transport.request("POST", "/v1/api_keys", payload=payload))

    def revoke(self, *, params: t.ApiKeysRevokeParams) -> t.ApiKey:
        """POST /v1/api_keys/{api_key_id}/revoke"""
        return cast(t.ApiKey, self._transport.request("POST", "/v1/api_keys/{api_key_id}/revoke", params=params))

class Webhooks(_Group):
    def list(self) -> builtins.list[t.Webhook]:
        """GET /v1/webhooks"""
        return cast(builtins.list[t.Webhook], self._transport.request("GET", "/v1/webhooks"))

    def create(self, *, payload: t.WebhookInput) -> t.NewWebhook:
        """POST /v1/webhooks"""
        return cast(t.NewWebhook, self._transport.request("POST", "/v1/webhooks", payload=payload))

    def update(self, *, params: t.WebhooksUpdateParams, payload: t.WebhookUpdate) -> t.Webhook:
        """PATCH /v1/webhooks/{webhook_id}"""
        return cast(t.Webhook, self._transport.request("PATCH", "/v1/webhooks/{webhook_id}", params=params, payload=payload))

    def delete(self, *, params: t.WebhooksDeleteParams) -> None:
        """DELETE /v1/webhooks/{webhook_id}"""
        self._transport.request("DELETE", "/v1/webhooks/{webhook_id}", params=params)

    def rotate_secret(self, *, params: t.WebhooksRotateSecretParams) -> t.WebhookSigningSecret:
        """POST /v1/webhooks/{webhook_id}/rotate_secret"""
        return cast(t.WebhookSigningSecret, self._transport.request("POST", "/v1/webhooks/{webhook_id}/rotate_secret", params=params))

class Audit(_Group):
    def list(self, *, query: t.AuditListQuery | None = None) -> t.AuditListResponse:
        """GET /v1/audit"""
        return cast(t.AuditListResponse, self._transport.request("GET", "/v1/audit", query=query))

    def iterate(self, *, limit: int = 50, cursor: str | None = None) -> Iterator[t.AuditEntry]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/audit", limit, cursor=cursor)

class Jobs(_Group, JobSubmission, JobReads):
    def index(self, *, params: t.JobsIndexParams, payload: t.JobsIndexPayload) -> t.JobsIndexResponse:
        """POST /v1/jobs/{job_id}/index"""
        return cast(t.JobsIndexResponse, self._transport.request("POST", "/v1/jobs/{job_id}/index", params=params, payload=payload))

    def hint(self, *, payload: t.JobHint) -> None:
        """POST /v1/jobs/hint"""
        self._transport.request("POST", "/v1/jobs/hint", payload=payload)

    def _create(self, *, payload: t.JobInput) -> t.NewJob:
        """POST /v1/jobs"""
        return cast(t.NewJob, self._transport.request("POST", "/v1/jobs", payload=payload))

    def list(self, *, query: t.JobsListQuery | None = None) -> t.JobsListResponse:
        """GET /v1/jobs"""
        return cast(t.JobsListResponse, self._transport.request("GET", "/v1/jobs", query=query))

    def iterate(self, *, limit: int = 50, cursor: str | None = None, project_id: str | None = None) -> Iterator[t.Job]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/jobs", limit, cursor=cursor, project_id=project_id)

    def _get(self, *, params: t.JobsGetParams) -> t.Job:
        """GET /v1/jobs/{job_id}"""
        return cast(t.Job, self._transport.request("GET", "/v1/jobs/{job_id}", params=params))

    def delete(self, *, params: t.JobsDeleteParams) -> None:
        """DELETE /v1/jobs/{job_id}"""
        self._transport.request("DELETE", "/v1/jobs/{job_id}", params=params)

    def get_result(self, *, params: t.JobsGetResultParams, query: t.JobsGetResultQuery | None = None) -> t.JobsGetResultResponse:
        """GET /v1/jobs/{job_id}/result"""
        return cast(t.JobsGetResultResponse, self._transport.request("GET", "/v1/jobs/{job_id}/result", params=params, query=query, response_headers={"202":["retry-after"],"303":["location","x-felix-run"]}))

    def list_downloads(self, *, params: t.JobsListDownloadsParams) -> builtins.list[t.JobDownload]:
        """GET /v1/jobs/{job_id}/downloads"""
        return cast(builtins.list[t.JobDownload], self._transport.request("GET", "/v1/jobs/{job_id}/downloads", params=params))

    def cancel(self, *, params: t.JobsCancelParams) -> t.Job:
        """POST /v1/jobs/{job_id}/cancel"""
        return cast(t.Job, self._transport.request("POST", "/v1/jobs/{job_id}/cancel", params=params))

    def retry(self, *, params: t.JobsRetryParams) -> t.Job:
        """POST /v1/jobs/{job_id}/retry"""
        return cast(t.Job, self._transport.request("POST", "/v1/jobs/{job_id}/retry", params=params))

    def delete_many(self, *, payload: t.JobDeletion) -> None:
        """POST /v1/jobs/bulk-delete"""
        self._transport.request("POST", "/v1/jobs/bulk-delete", payload=payload)

    def grant_support(self, *, params: t.JobsGrantSupportParams, payload: t.JobsGrantSupportPayload) -> t.SupportGrant:
        """POST /v1/jobs/{job_id}/support_grants"""
        return cast(t.SupportGrant, self._transport.request("POST", "/v1/jobs/{job_id}/support_grants", params=params, payload=payload))

    def list_support_grants(self, *, params: t.JobsListSupportGrantsParams) -> builtins.list[t.SupportGrant]:
        """GET /v1/jobs/{job_id}/support_grants"""
        return cast(builtins.list[t.SupportGrant], self._transport.request("GET", "/v1/jobs/{job_id}/support_grants", params=params))

    def end_support_grant(self, *, params: t.JobsEndSupportGrantParams) -> t.SupportGrant:
        """POST /v1/jobs/{job_id}/support_grants/{grant_id}/end"""
        return cast(t.SupportGrant, self._transport.request("POST", "/v1/jobs/{job_id}/support_grants/{grant_id}/end", params=params))

class Search(_Group):
    def search(self, *, payload: t.SearchInput) -> t.SearchResults:
        """POST /v1/search"""
        return cast(t.SearchResults, self._transport.request("POST", "/v1/search", payload=payload))

class Credits(_Group):
    def balance(self) -> t.CreditBalance:
        """GET /v1/credits"""
        return cast(t.CreditBalance, self._transport.request("GET", "/v1/credits"))

    def list_entries(self, *, query: t.CreditsListEntriesQuery | None = None) -> t.CreditsListEntriesResponse:
        """GET /v1/credits/entries"""
        return cast(t.CreditsListEntriesResponse, self._transport.request("GET", "/v1/credits/entries", query=query))

    def iterate_entries(self, *, limit: int = 50, cursor: str | None = None) -> Iterator[t.CreditEntry]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/credits/entries", limit, cursor=cursor)

    def list_usage(self, *, query: t.CreditsListUsageQuery | None = None) -> t.CreditsListUsageResponse:
        """GET /v1/credits/usage"""
        return cast(t.CreditsListUsageResponse, self._transport.request("GET", "/v1/credits/usage", query=query))

    def iterate_usage(self, *, limit: int = 50, cursor: str | None = None, project_id: str | None = None, job_id: str | None = None) -> Iterator[t.UsageRecord]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/credits/usage", limit, cursor=cursor, project_id=project_id, job_id=job_id)

class Billing(_Group):
    def take_team_plan(self) -> t.StripeHandOff:
        """POST /v1/billing/subscribe"""
        return cast(t.StripeHandOff, self._transport.request("POST", "/v1/billing/subscribe"))

    def leave_team_plan(self) -> t.Organisation:
        """POST /v1/billing/cancel"""
        return cast(t.Organisation, self._transport.request("POST", "/v1/billing/cancel"))

    def buy_credits(self) -> t.StripeHandOff:
        """POST /v1/billing/credit_purchases"""
        return cast(t.StripeHandOff, self._transport.request("POST", "/v1/billing/credit_purchases"))

    def open_portal(self) -> t.StripeHandOff:
        """POST /v1/billing/portal"""
        return cast(t.StripeHandOff, self._transport.request("POST", "/v1/billing/portal"))

    def list_seats(self) -> builtins.list[t.Seat]:
        """GET /v1/billing/seats"""
        return cast(builtins.list[t.Seat], self._transport.request("GET", "/v1/billing/seats"))

class Realtime(_Group):
    def create_ticket(self) -> t.RealtimeTicket:
        """POST /v1/realtime/tickets"""
        return cast(t.RealtimeTicket, self._transport.request("POST", "/v1/realtime/tickets"))

class Client:
    """Create a typed client bound to one HTTPS origin."""
    def __init__(self, *, base_url: str, token: str, timeout: float = 30, realtime_url: str | None = None) -> None:
        transport = Transport(base_url, token, timeout)
        self.me = Me(transport)
        self.organisation = Organisation(transport)
        self.members = Members(transport)
        self.roles = Roles(transport)
        self.projects = Projects(transport)
        self.api_keys = ApiKeys(transport)
        self.webhooks = Webhooks(transport)
        self.audit = Audit(transport)
        self.jobs = Jobs(transport)
        self.search = Search(transport)
        self.credits = Credits(transport)
        self.billing = Billing(transport)
        self.realtime = Realtime(transport)
        self.jobs._ticket = self.realtime.create_ticket
        self.jobs._realtime_url = realtime_url

class _Me:
    """Flat me operations."""
    def __init__(self, api: Me, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def get(self) -> t.Me:
        """GET /v1/me"""
        return self._api.get()

class _Organisation:
    """Flat organisation operations."""
    def __init__(self, api: Organisation, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def get(self) -> t.Organisation:
        """GET /v1/organisation"""
        return self._api.get()

    def update(self, **fields: Unpack[t.OrganisationSettings]) -> t.Organisation:
        """PATCH /v1/organisation"""
        return self._api.update(payload=fields)

    def delete(self) -> t.Organisation:
        """DELETE /v1/organisation"""
        return self._api.delete()

    def cancel_deletion(self) -> t.Organisation:
        """POST /v1/organisation/cancel_deletion"""
        return self._api.cancel_deletion()

class _Members:
    """Flat members operations."""
    def __init__(self, api: Members, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def list(self, *, cursor: str | None = None, limit: int | None = None) -> t.MembersListResponse:
        """GET /v1/members"""
        query: t.MembersListQuery = {}
        if cursor is not None: query["cursor"] = cursor
        if limit is not None: query["limit"] = str(limit)
        return self._api.list(query=query)

    def iterate(self, *, cursor: str | None = None, limit: int | None = None) -> Iterator[t.Member]:
        """Fetch the next page only as needed."""
        return self._api.iterate(cursor=cursor, limit=50 if limit is None else limit)

    def invite(self, **fields: Unpack[t.Invitation]) -> None:
        """POST /v1/members/invitations"""
        self._api.invite(payload=fields)

    def update(self, user_id: str, **fields: Unpack[t.MemberUpdate]) -> t.Member:
        """PATCH /v1/members/{user_id}"""
        return self._api.update(params={"user_id":user_id}, payload=fields)

    def remove(self, user_id: str) -> None:
        """DELETE /v1/members/{user_id}"""
        self._api.remove(params={"user_id":user_id})

class _Roles:
    """Flat roles operations."""
    def __init__(self, api: Roles, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def list(self) -> builtins.list[t.Role]:
        """GET /v1/roles"""
        return self._api.list()

    def create(self, **fields: Unpack[t.RoleInput]) -> t.Role:
        """POST /v1/roles"""
        return self._api.create(payload=fields)

    def update(self, role_id: str, **fields: Unpack[t.RoleInput]) -> t.Role:
        """PUT /v1/roles/{role_id}"""
        return self._api.update(params={"role_id":role_id}, payload=fields)

    def delete(self, role_id: str) -> None:
        """DELETE /v1/roles/{role_id}"""
        self._api.delete(params={"role_id":role_id})

class _Projects:
    """Flat projects operations."""
    def __init__(self, api: Projects, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def list(self, *, cursor: str | None = None, limit: int | None = None, being_deleted: bool | None = None) -> t.ProjectsListResponse:
        """GET /v1/projects"""
        query: t.ProjectsListQuery = {}
        if cursor is not None: query["cursor"] = cursor
        if limit is not None: query["limit"] = str(limit)
        if being_deleted: query["being_deleted"] = "true"
        return self._api.list(query=query)

    def iterate(self, *, cursor: str | None = None, limit: int | None = None, being_deleted: bool | None = None) -> Iterator[t.Project]:
        """Fetch the next page only as needed."""
        return self._api.iterate(cursor=cursor, limit=50 if limit is None else limit, being_deleted=("true" if being_deleted else None))

    def create(self, **fields: Unpack[t.ProjectInput]) -> t.Project:
        """POST /v1/projects"""
        return self._api.create(payload=fields)

    def get(self, project_id: str) -> t.Project:
        """GET /v1/projects/{project_id}"""
        return self._api.get(params={"project_id":project_id})

    def update(self, project_id: str, **fields: Unpack[t.ProjectUpdate]) -> t.Project:
        """PATCH /v1/projects/{project_id}"""
        return self._api.update(params={"project_id":project_id}, payload=fields)

    def delete(self, project_id: str) -> t.Project:
        """DELETE /v1/projects/{project_id}"""
        return self._api.delete(params={"project_id":project_id})

    def cancel_deletion(self, project_id: str) -> t.Project:
        """POST /v1/projects/{project_id}/cancel_deletion"""
        return self._api.cancel_deletion(params={"project_id":project_id})

    def list_members(self, project_id: str) -> builtins.list[t.ProjectMember]:
        """GET /v1/projects/{project_id}/members"""
        return self._api.list_members(params={"project_id":project_id})

    def set_member(self, project_id: str, user_id: str, **fields: Unpack[t.ProjectMemberInput]) -> t.ProjectMember:
        """PUT /v1/projects/{project_id}/members/{user_id}"""
        return self._api.set_member(params={"project_id":project_id, "user_id":user_id}, payload=fields)

    def remove_member(self, project_id: str, user_id: str) -> None:
        """DELETE /v1/projects/{project_id}/members/{user_id}"""
        self._api.remove_member(params={"project_id":project_id, "user_id":user_id})

class _ApiKeys:
    """Flat api_keys operations."""
    def __init__(self, api: ApiKeys, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def list(self, *, cursor: str | None = None, limit: int | None = None, created_by: str | None = None, active: bool | None = None) -> t.ApiKeysListResponse:
        """GET /v1/api_keys"""
        query: t.ApiKeysListQuery = {}
        if cursor is not None: query["cursor"] = cursor
        if limit is not None: query["limit"] = str(limit)
        if created_by is not None: query["created_by"] = created_by
        if active: query["active"] = "true"
        return self._api.list(query=query)

    def iterate(self, *, cursor: str | None = None, limit: int | None = None, created_by: str | None = None, active: bool | None = None) -> Iterator[t.ApiKey]:
        """Fetch the next page only as needed."""
        return self._api.iterate(cursor=cursor, limit=50 if limit is None else limit, created_by=created_by, active=("true" if active else None))

    def create(self, **fields: Unpack[t.ApiKeyInput]) -> t.NewApiKey:
        """POST /v1/api_keys"""
        return self._api.create(payload=fields)

    def revoke(self, api_key_id: str) -> t.ApiKey:
        """POST /v1/api_keys/{api_key_id}/revoke"""
        return self._api.revoke(params={"api_key_id":api_key_id})

class _Webhooks:
    """Flat webhooks operations."""
    def __init__(self, api: Webhooks, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def list(self) -> builtins.list[t.Webhook]:
        """GET /v1/webhooks"""
        return self._api.list()

    def create(self, **fields: Unpack[t.WebhookInput]) -> t.NewWebhook:
        """POST /v1/webhooks"""
        return self._api.create(payload=fields)

    def update(self, webhook_id: str, **fields: Unpack[t.WebhookUpdate]) -> t.Webhook:
        """PATCH /v1/webhooks/{webhook_id}"""
        return self._api.update(params={"webhook_id":webhook_id}, payload=fields)

    def delete(self, webhook_id: str) -> None:
        """DELETE /v1/webhooks/{webhook_id}"""
        self._api.delete(params={"webhook_id":webhook_id})

    def rotate_secret(self, webhook_id: str) -> t.WebhookSigningSecret:
        """POST /v1/webhooks/{webhook_id}/rotate_secret"""
        return self._api.rotate_secret(params={"webhook_id":webhook_id})

class _Audit:
    """Flat audit operations."""
    def __init__(self, api: Audit, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def list(self, *, cursor: str | None = None, limit: int | None = None) -> t.AuditListResponse:
        """GET /v1/audit"""
        query: t.AuditListQuery = {}
        if cursor is not None: query["cursor"] = cursor
        if limit is not None: query["limit"] = str(limit)
        return self._api.list(query=query)

    def iterate(self, *, cursor: str | None = None, limit: int | None = None) -> Iterator[t.AuditEntry]:
        """Fetch the next page only as needed."""
        return self._api.iterate(cursor=cursor, limit=50 if limit is None else limit)

class _Jobs:
    """Flat jobs operations."""
    def __init__(self, api: Jobs, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project
        self.result, self.watch = api.result, api.watch

    def list(self, *, cursor: str | None = None, limit: int | None = None, project_id: str | None = None) -> t.JobsListResponse:
        """GET /v1/jobs"""
        if project_id is None: project_id = self._project
        query: t.JobsListQuery = {}
        if cursor is not None: query["cursor"] = cursor
        if limit is not None: query["limit"] = str(limit)
        if project_id is not None: query["project_id"] = project_id
        return self._api.list(query=query)

    def iterate(self, *, cursor: str | None = None, limit: int | None = None, project_id: str | None = None) -> Iterator[t.Job]:
        """Fetch the next page only as needed."""
        if project_id is None: project_id = self._project
        return self._api.iterate(cursor=cursor, limit=50 if limit is None else limit, project_id=project_id)

    def get(self, job_id: str) -> t.Job:
        """GET /v1/jobs/{job_id}"""
        return self._api.get(params={"job_id":job_id})

    def delete(self, job_id: str) -> None:
        """DELETE /v1/jobs/{job_id}"""
        self._api.delete(params={"job_id":job_id})

    def list_downloads(self, job_id: str) -> builtins.list[t.JobDownload]:
        """GET /v1/jobs/{job_id}/downloads"""
        return self._api.list_downloads(params={"job_id":job_id})

    def cancel(self, job_id: str) -> t.Job:
        """POST /v1/jobs/{job_id}/cancel"""
        return self._api.cancel(params={"job_id":job_id})

    def retry(self, job_id: str) -> t.Job:
        """POST /v1/jobs/{job_id}/retry"""
        return self._api.retry(params={"job_id":job_id})

    def delete_many(self, **fields: Unpack[t.JobDeletion]) -> None:
        """POST /v1/jobs/bulk-delete"""
        self._api.delete_many(payload=fields)

    def grant_support(self, job_id: str, **fields: Unpack[t.JobsGrantSupportPayload]) -> t.SupportGrant:
        """POST /v1/jobs/{job_id}/support_grants"""
        return self._api.grant_support(params={"job_id":job_id}, payload=fields)

    def list_support_grants(self, job_id: str) -> builtins.list[t.SupportGrant]:
        """GET /v1/jobs/{job_id}/support_grants"""
        return self._api.list_support_grants(params={"job_id":job_id})

    def end_support_grant(self, job_id: str, grant_id: str) -> t.SupportGrant:
        """POST /v1/jobs/{job_id}/support_grants/{grant_id}/end"""
        return self._api.end_support_grant(params={"job_id":job_id, "grant_id":grant_id})

class _Credits:
    """Flat credits operations."""
    def __init__(self, api: Credits, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def balance(self) -> t.CreditBalance:
        """GET /v1/credits"""
        return self._api.balance()

    def list_entries(self, *, cursor: str | None = None, limit: int | None = None) -> t.CreditsListEntriesResponse:
        """GET /v1/credits/entries"""
        query: t.CreditsListEntriesQuery = {}
        if cursor is not None: query["cursor"] = cursor
        if limit is not None: query["limit"] = str(limit)
        return self._api.list_entries(query=query)

    def iterate_entries(self, *, cursor: str | None = None, limit: int | None = None) -> Iterator[t.CreditEntry]:
        """Fetch the next page only as needed."""
        return self._api.iterate_entries(cursor=cursor, limit=50 if limit is None else limit)

    def list_usage(self, *, cursor: str | None = None, limit: int | None = None, project_id: str | None = None, job_id: str | None = None) -> t.CreditsListUsageResponse:
        """GET /v1/credits/usage"""
        if project_id is None: project_id = self._project
        query: t.CreditsListUsageQuery = {}
        if cursor is not None: query["cursor"] = cursor
        if limit is not None: query["limit"] = str(limit)
        if project_id is not None: query["project_id"] = project_id
        if job_id is not None: query["job_id"] = job_id
        return self._api.list_usage(query=query)

    def iterate_usage(self, *, cursor: str | None = None, limit: int | None = None, project_id: str | None = None, job_id: str | None = None) -> Iterator[t.UsageRecord]:
        """Fetch the next page only as needed."""
        if project_id is None: project_id = self._project
        return self._api.iterate_usage(cursor=cursor, limit=50 if limit is None else limit, project_id=project_id, job_id=job_id)

class _Billing:
    """Flat billing operations."""
    def __init__(self, api: Billing, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def take_team_plan(self) -> t.StripeHandOff:
        """POST /v1/billing/subscribe"""
        return self._api.take_team_plan()

    def leave_team_plan(self) -> t.Organisation:
        """POST /v1/billing/cancel"""
        return self._api.leave_team_plan()

    def buy_credits(self) -> t.StripeHandOff:
        """POST /v1/billing/credit_purchases"""
        return self._api.buy_credits()

    def open_portal(self) -> t.StripeHandOff:
        """POST /v1/billing/portal"""
        return self._api.open_portal()

    def list_seats(self) -> builtins.list[t.Seat]:
        """GET /v1/billing/seats"""
        return self._api.list_seats()

class _Realtime:
    """Flat realtime operations."""
    def __init__(self, api: Realtime, project: str | None) -> None:
        """Bind one group to this client."""
        self._api, self._project = api, project

    def create_ticket(self) -> t.RealtimeTicket:
        """POST /v1/realtime/tickets"""
        return self._api.create_ticket()

class Operations:
    """Public methods generated from the same routes as Client."""
    def __init__(self, api: Client, project: str | None) -> None:
        """Bind all groups to one transport."""
        self.me = _Me(api.me, project)
        self.organisation = _Organisation(api.organisation, project)
        self.members = _Members(api.members, project)
        self.roles = _Roles(api.roles, project)
        self.projects = _Projects(api.projects, project)
        self.api_keys = _ApiKeys(api.api_keys, project)
        self.webhooks = _Webhooks(api.webhooks, project)
        self.audit = _Audit(api.audit, project)
        self.jobs = _Jobs(api.jobs, project)
        self.credits = _Credits(api.credits, project)
        self.billing = _Billing(api.billing, project)
        self.realtime = _Realtime(api.realtime, project)
