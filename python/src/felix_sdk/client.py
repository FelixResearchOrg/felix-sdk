"""Generated public operations. Transport lives in _http.py."""

from __future__ import annotations

import builtins
from collections.abc import Iterator
from typing import Literal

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
        return self._transport.request("GET", "/v1/me")

class Organisation(_Group):
    def get(self) -> t.Organisation:
        """GET /v1/organisation"""
        return self._transport.request("GET", "/v1/organisation")

    def update(self, *, payload: t.OrganisationSettings) -> t.Organisation:
        """PATCH /v1/organisation"""
        return self._transport.request("PATCH", "/v1/organisation", payload=payload)

    def delete(self) -> t.Organisation:
        """DELETE /v1/organisation"""
        return self._transport.request("DELETE", "/v1/organisation")

    def cancel_deletion(self) -> t.Organisation:
        """POST /v1/organisation/cancel_deletion"""
        return self._transport.request("POST", "/v1/organisation/cancel_deletion")

class Members(_Group):
    def list(self, *, query: t.MembersListQuery | None = None) -> t.MembersListResponse:
        """GET /v1/members"""
        return self._transport.request("GET", "/v1/members", query=query)

    def iterate(self, *, limit: int = 50, cursor: str | None = None) -> Iterator[t.Member]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/members", limit, cursor=cursor)

    def invite(self, *, payload: t.Invitation) -> None:
        """POST /v1/invitations"""
        self._transport.request("POST", "/v1/invitations", payload=payload)

    def update(self, *, params: t.MembersUpdateParams, payload: t.MemberUpdate) -> t.Member:
        """PATCH /v1/members/{user_id}"""
        return self._transport.request("PATCH", "/v1/members/{user_id}", params=params, payload=payload)

    def remove(self, *, params: t.MembersRemoveParams) -> None:
        """DELETE /v1/members/{user_id}"""
        self._transport.request("DELETE", "/v1/members/{user_id}", params=params)

class Roles(_Group):
    def list(self) -> builtins.list[t.Role]:
        """GET /v1/roles"""
        return self._transport.request("GET", "/v1/roles")

    def create(self, *, payload: t.RoleInput) -> t.Role:
        """POST /v1/roles"""
        return self._transport.request("POST", "/v1/roles", payload=payload)

    def update(self, *, params: t.RolesUpdateParams, payload: t.RoleInput) -> t.Role:
        """PUT /v1/roles/{role_id}"""
        return self._transport.request("PUT", "/v1/roles/{role_id}", params=params, payload=payload)

    def delete(self, *, params: t.RolesDeleteParams) -> None:
        """DELETE /v1/roles/{role_id}"""
        self._transport.request("DELETE", "/v1/roles/{role_id}", params=params)

class Projects(_Group):
    def list(self, *, query: t.ProjectsListQuery | None = None) -> t.ProjectsListResponse:
        """GET /v1/projects"""
        return self._transport.request("GET", "/v1/projects", query=query)

    def iterate(self, *, limit: int = 50, cursor: str | None = None, being_deleted: Literal["true"] | None = None) -> Iterator[t.Project]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/projects", limit, cursor=cursor, being_deleted=being_deleted)

    def create(self, *, payload: t.ProjectInput) -> t.Project:
        """POST /v1/projects"""
        return self._transport.request("POST", "/v1/projects", payload=payload)

    def get(self, *, params: t.ProjectsGetParams) -> t.Project:
        """GET /v1/projects/{project_id}"""
        return self._transport.request("GET", "/v1/projects/{project_id}", params=params)

    def update(self, *, params: t.ProjectsUpdateParams, payload: t.ProjectUpdate) -> t.Project:
        """PATCH /v1/projects/{project_id}"""
        return self._transport.request("PATCH", "/v1/projects/{project_id}", params=params, payload=payload)

    def delete(self, *, params: t.ProjectsDeleteParams) -> t.Project:
        """DELETE /v1/projects/{project_id}"""
        return self._transport.request("DELETE", "/v1/projects/{project_id}", params=params)

    def cancel_deletion(self, *, params: t.ProjectsCancelDeletionParams) -> t.Project:
        """POST /v1/projects/{project_id}/cancel_deletion"""
        return self._transport.request("POST", "/v1/projects/{project_id}/cancel_deletion", params=params)

    def list_members(self, *, params: t.ProjectsListMembersParams) -> builtins.list[t.ProjectMember]:
        """GET /v1/projects/{project_id}/members"""
        return self._transport.request("GET", "/v1/projects/{project_id}/members", params=params)

    def set_member(self, *, params: t.ProjectsSetMemberParams, payload: t.ProjectMemberInput) -> t.ProjectMember:
        """PUT /v1/projects/{project_id}/members/{user_id}"""
        return self._transport.request("PUT", "/v1/projects/{project_id}/members/{user_id}", params=params, payload=payload)

    def remove_member(self, *, params: t.ProjectsRemoveMemberParams) -> None:
        """DELETE /v1/projects/{project_id}/members/{user_id}"""
        self._transport.request("DELETE", "/v1/projects/{project_id}/members/{user_id}", params=params)

class ApiKeys(_Group):
    def list(self, *, query: t.ApiKeysListQuery | None = None) -> t.ApiKeysListResponse:
        """GET /v1/api_keys"""
        return self._transport.request("GET", "/v1/api_keys", query=query)

    def iterate(self, *, limit: int = 50, cursor: str | None = None, created_by: str | None = None, active: Literal["true"] | None = None) -> Iterator[t.ApiKey]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/api_keys", limit, cursor=cursor, created_by=created_by, active=active)

    def create(self, *, payload: t.ApiKeyInput) -> t.NewApiKey:
        """POST /v1/api_keys"""
        return self._transport.request("POST", "/v1/api_keys", payload=payload)

    def revoke(self, *, params: t.ApiKeysRevokeParams) -> t.ApiKey:
        """POST /v1/api_keys/{api_key_id}/revoke"""
        return self._transport.request("POST", "/v1/api_keys/{api_key_id}/revoke", params=params)

class Webhooks(_Group):
    def list(self) -> builtins.list[t.Webhook]:
        """GET /v1/webhooks"""
        return self._transport.request("GET", "/v1/webhooks")

    def create(self, *, payload: t.WebhookInput) -> t.NewWebhook:
        """POST /v1/webhooks"""
        return self._transport.request("POST", "/v1/webhooks", payload=payload)

    def update(self, *, params: t.WebhooksUpdateParams, payload: t.WebhookUpdate) -> t.Webhook:
        """PATCH /v1/webhooks/{webhook_id}"""
        return self._transport.request("PATCH", "/v1/webhooks/{webhook_id}", params=params, payload=payload)

    def delete(self, *, params: t.WebhooksDeleteParams) -> None:
        """DELETE /v1/webhooks/{webhook_id}"""
        self._transport.request("DELETE", "/v1/webhooks/{webhook_id}", params=params)

    def rotate_secret(self, *, params: t.WebhooksRotateSecretParams) -> t.WebhookSigningSecret:
        """POST /v1/webhooks/{webhook_id}/rotate_secret"""
        return self._transport.request("POST", "/v1/webhooks/{webhook_id}/rotate_secret", params=params)

class Audit(_Group):
    def list(self, *, query: t.AuditListQuery | None = None) -> t.AuditListResponse:
        """GET /v1/audit_entries"""
        return self._transport.request("GET", "/v1/audit_entries", query=query)

    def iterate(self, *, limit: int = 50, cursor: str | None = None) -> Iterator[t.AuditEntry]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/audit_entries", limit, cursor=cursor)

class Jobs(_Group, JobSubmission, JobReads):
    def hint(self, *, payload: t.JobHint) -> None:
        """POST /v1/jobs/hint"""
        self._transport.request("POST", "/v1/jobs/hint", payload=payload)

    def _create(self, *, payload: t.JobInput) -> t.NewJob:
        """POST /v1/jobs"""
        return self._transport.request("POST", "/v1/jobs", payload=payload)

    def list(self, *, query: t.JobsListQuery | None = None) -> t.JobsListResponse:
        """GET /v1/jobs"""
        return self._transport.request("GET", "/v1/jobs", query=query)

    def iterate(self, *, limit: int = 50, cursor: str | None = None, project_id: str | None = None) -> Iterator[t.Job]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/jobs", limit, cursor=cursor, project_id=project_id)

    def _get(self, *, params: t.JobsGetParams) -> t.Job:
        """GET /v1/jobs/{job_id}"""
        return self._transport.request("GET", "/v1/jobs/{job_id}", params=params)

    def delete(self, *, params: t.JobsDeleteParams) -> None:
        """DELETE /v1/jobs/{job_id}"""
        self._transport.request("DELETE", "/v1/jobs/{job_id}", params=params)

    def list_downloads(self, *, params: t.JobsListDownloadsParams) -> builtins.list[t.JobDownload]:
        """GET /v1/jobs/{job_id}/downloads"""
        return self._transport.request("GET", "/v1/jobs/{job_id}/downloads", params=params)

    def cancel(self, *, params: t.JobsCancelParams) -> t.Job:
        """POST /v1/jobs/{job_id}/cancel"""
        return self._transport.request("POST", "/v1/jobs/{job_id}/cancel", params=params)

    def retry(self, *, params: t.JobsRetryParams) -> t.Job:
        """POST /v1/jobs/{job_id}/retry"""
        return self._transport.request("POST", "/v1/jobs/{job_id}/retry", params=params)

    def delete_many(self, *, payload: t.JobDeletion) -> None:
        """POST /v1/jobs/delete"""
        self._transport.request("POST", "/v1/jobs/delete", payload=payload)

    def grant_support(self, *, params: t.JobsGrantSupportParams, payload: t.JobsGrantSupportPayload) -> t.SupportGrant:
        """POST /v1/jobs/{job_id}/support_grants"""
        return self._transport.request("POST", "/v1/jobs/{job_id}/support_grants", params=params, payload=payload)

    def list_support_grants(self, *, params: t.JobsListSupportGrantsParams) -> builtins.list[t.SupportGrant]:
        """GET /v1/jobs/{job_id}/support_grants"""
        return self._transport.request("GET", "/v1/jobs/{job_id}/support_grants", params=params)

    def end_support_grant(self, *, params: t.JobsEndSupportGrantParams) -> t.SupportGrant:
        """POST /v1/jobs/{job_id}/support_grants/{grant_id}/end"""
        return self._transport.request("POST", "/v1/jobs/{job_id}/support_grants/{grant_id}/end", params=params)

class Search(_Group):
    def search(self, *, payload: t.SearchInput) -> t.SearchResults:
        """POST /v1/search"""
        return self._transport.request("POST", "/v1/search", payload=payload)

class Credits(_Group):
    def balance(self) -> t.CreditBalance:
        """GET /v1/credits"""
        return self._transport.request("GET", "/v1/credits")

    def list_entries(self, *, query: t.CreditsListEntriesQuery | None = None) -> t.CreditsListEntriesResponse:
        """GET /v1/credits/entries"""
        return self._transport.request("GET", "/v1/credits/entries", query=query)

    def iterate_entries(self, *, limit: int = 50, cursor: str | None = None) -> Iterator[t.CreditEntry]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/credits/entries", limit, cursor=cursor)

    def list_usage(self, *, query: t.CreditsListUsageQuery | None = None) -> t.CreditsListUsageResponse:
        """GET /v1/usage"""
        return self._transport.request("GET", "/v1/usage", query=query)

    def iterate_usage(self, *, limit: int = 50, cursor: str | None = None, project_id: str | None = None, job_id: str | None = None) -> Iterator[t.UsageRecord]:
        """Yield items lazily, preserving filters across pages."""
        return self._transport.items("/v1/usage", limit, cursor=cursor, project_id=project_id, job_id=job_id)

class Billing(_Group):
    def take_team_plan(self) -> t.StripeHandOff:
        """POST /v1/billing/team_plan"""
        return self._transport.request("POST", "/v1/billing/team_plan")

    def leave_team_plan(self) -> t.Organisation:
        """POST /v1/billing/leave_team_plan"""
        return self._transport.request("POST", "/v1/billing/leave_team_plan")

    def buy_credits(self) -> t.StripeHandOff:
        """POST /v1/billing/credit_purchases"""
        return self._transport.request("POST", "/v1/billing/credit_purchases")

    def open_portal(self) -> t.StripeHandOff:
        """POST /v1/billing/portal"""
        return self._transport.request("POST", "/v1/billing/portal")

    def list_seats(self) -> builtins.list[t.Seat]:
        """GET /v1/seats"""
        return self._transport.request("GET", "/v1/seats")

class Realtime(_Group):
    def create_ticket(self) -> t.RealtimeTicket:
        """POST /v1/realtime/tickets"""
        return self._transport.request("POST", "/v1/realtime/tickets")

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
