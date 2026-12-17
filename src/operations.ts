// Generated from the public API.
import type { Client } from "./index.js";
import { encode, type Input } from "./fields.js";
/** Bind the same documented operations to one immutable project default. */
export function operations(api: Client, projectId?: string) {
  return {
    me: {
      /** GET /v1/me */
      get: () => api.me.get(),
    },
    organisation: {
      /** GET /v1/organisation */
      get: () => api.organisation.get(),
      /** PATCH /v1/organisation */
      update: (
        input: Input<Parameters<typeof api.organisation.update>[0]["payload"]>,
      ) =>
        api.organisation.update({
          payload: encode(input) as Parameters<
            typeof api.organisation.update
          >[0]["payload"],
        }),
      /** DELETE /v1/organisation */
      delete: () => api.organisation.delete(),
      /** POST /v1/organisation/cancel_deletion */
      cancelDeletion: () => api.organisation.cancel_deletion(),
    },
    members: {
      /** GET /v1/members */
      list: (options: { cursor?: string; limit?: number } = {}) =>
        api.members.list({
          query: {
            ...(options.cursor !== undefined && { cursor: options.cursor }),
            limit: String(options.limit ?? 50),
          },
        }),
      /** Iterate over GET /v1/members */
      iterate: (options: { cursor?: string; limit?: number } = {}) =>
        api.members.iterate({
          ...(options.cursor !== undefined && { cursor: options.cursor }),
          limit: options.limit ?? 50,
        }),
      /** POST /v1/members/invitations */
      invite: (
        input: Input<Parameters<typeof api.members.invite>[0]["payload"]>,
      ) =>
        api.members.invite({
          payload: encode(input) as Parameters<
            typeof api.members.invite
          >[0]["payload"],
        }),
      /** PATCH /v1/members/{user_id} */
      update: (
        userId: string,
        input: Input<Parameters<typeof api.members.update>[0]["payload"]>,
      ) =>
        api.members.update({
          params: { user_id: userId },
          payload: encode(input) as Parameters<
            typeof api.members.update
          >[0]["payload"],
        }),
      /** DELETE /v1/members/{user_id} */
      remove: (userId: string) =>
        api.members.remove({ params: { user_id: userId } }),
    },
    roles: {
      /** GET /v1/roles */
      list: () => api.roles.list(),
      /** POST /v1/roles */
      create: (
        input: Input<Parameters<typeof api.roles.create>[0]["payload"]>,
      ) =>
        api.roles.create({
          payload: encode(input) as Parameters<
            typeof api.roles.create
          >[0]["payload"],
        }),
      /** PUT /v1/roles/{role_id} */
      update: (
        roleId: string,
        input: Input<Parameters<typeof api.roles.update>[0]["payload"]>,
      ) =>
        api.roles.update({
          params: { role_id: roleId },
          payload: encode(input) as Parameters<
            typeof api.roles.update
          >[0]["payload"],
        }),
      /** DELETE /v1/roles/{role_id} */
      delete: (roleId: string) =>
        api.roles.delete({ params: { role_id: roleId } }),
    },
    projects: {
      /** GET /v1/projects */
      list: (
        options: {
          cursor?: string;
          limit?: number;
          beingDeleted?: boolean;
        } = {},
      ) =>
        api.projects.list({
          query: {
            ...(options.cursor !== undefined && { cursor: options.cursor }),
            limit: String(options.limit ?? 50),
            ...(options.beingDeleted && { being_deleted: "true" as const }),
          },
        }),
      /** Iterate over GET /v1/projects */
      iterate: (
        options: {
          cursor?: string;
          limit?: number;
          beingDeleted?: boolean;
        } = {},
      ) =>
        api.projects.iterate({
          ...(options.cursor !== undefined && { cursor: options.cursor }),
          limit: options.limit ?? 50,
          ...(options.beingDeleted && { being_deleted: "true" as const }),
        }),
      /** POST /v1/projects */
      create: (
        input: Input<Parameters<typeof api.projects.create>[0]["payload"]>,
      ) =>
        api.projects.create({
          payload: encode(input) as Parameters<
            typeof api.projects.create
          >[0]["payload"],
        }),
      /** GET /v1/projects/{project_id} */
      get: (projectId: string) =>
        api.projects.get({ params: { project_id: projectId } }),
      /** PATCH /v1/projects/{project_id} */
      update: (
        projectId: string,
        input: Input<Parameters<typeof api.projects.update>[0]["payload"]>,
      ) =>
        api.projects.update({
          params: { project_id: projectId },
          payload: encode(input) as Parameters<
            typeof api.projects.update
          >[0]["payload"],
        }),
      /** DELETE /v1/projects/{project_id} */
      delete: (projectId: string) =>
        api.projects.delete({ params: { project_id: projectId } }),
      /** POST /v1/projects/{project_id}/cancel_deletion */
      cancelDeletion: (projectId: string) =>
        api.projects.cancel_deletion({ params: { project_id: projectId } }),
      /** GET /v1/projects/{project_id}/members */
      listMembers: (projectId: string) =>
        api.projects.list_members({ params: { project_id: projectId } }),
      /** PUT /v1/projects/{project_id}/members/{user_id} */
      setMember: (
        projectId: string,
        userId: string,
        input: Input<Parameters<typeof api.projects.set_member>[0]["payload"]>,
      ) =>
        api.projects.set_member({
          params: { project_id: projectId, user_id: userId },
          payload: encode(input) as Parameters<
            typeof api.projects.set_member
          >[0]["payload"],
        }),
      /** DELETE /v1/projects/{project_id}/members/{user_id} */
      removeMember: (projectId: string, userId: string) =>
        api.projects.remove_member({
          params: { project_id: projectId, user_id: userId },
        }),
    },
    apiKeys: {
      /** GET /v1/api_keys */
      list: (
        options: {
          cursor?: string;
          limit?: number;
          createdBy?: string;
          active?: boolean;
        } = {},
      ) =>
        api.api_keys.list({
          query: {
            ...(options.cursor !== undefined && { cursor: options.cursor }),
            limit: String(options.limit ?? 50),
            ...(options.createdBy !== undefined && {
              created_by: options.createdBy,
            }),
            ...(options.active && { active: "true" as const }),
          },
        }),
      /** Iterate over GET /v1/api_keys */
      iterate: (
        options: {
          cursor?: string;
          limit?: number;
          createdBy?: string;
          active?: boolean;
        } = {},
      ) =>
        api.api_keys.iterate({
          ...(options.cursor !== undefined && { cursor: options.cursor }),
          limit: options.limit ?? 50,
          ...(options.createdBy !== undefined && {
            created_by: options.createdBy,
          }),
          ...(options.active && { active: "true" as const }),
        }),
      /** POST /v1/api_keys */
      create: (
        input: Input<Parameters<typeof api.api_keys.create>[0]["payload"]>,
      ) =>
        api.api_keys.create({
          payload: encode(input) as Parameters<
            typeof api.api_keys.create
          >[0]["payload"],
        }),
      /** POST /v1/api_keys/{api_key_id}/revoke */
      revoke: (apiKeyId: string) =>
        api.api_keys.revoke({ params: { api_key_id: apiKeyId } }),
    },
    webhooks: {
      /** GET /v1/webhooks */
      list: () => api.webhooks.list(),
      /** POST /v1/webhooks */
      create: (
        input: Input<Parameters<typeof api.webhooks.create>[0]["payload"]>,
      ) =>
        api.webhooks.create({
          payload: encode(input) as Parameters<
            typeof api.webhooks.create
          >[0]["payload"],
        }),
      /** PATCH /v1/webhooks/{webhook_id} */
      update: (
        webhookId: string,
        input: Input<Parameters<typeof api.webhooks.update>[0]["payload"]>,
      ) =>
        api.webhooks.update({
          params: { webhook_id: webhookId },
          payload: encode(input) as Parameters<
            typeof api.webhooks.update
          >[0]["payload"],
        }),
      /** DELETE /v1/webhooks/{webhook_id} */
      delete: (webhookId: string) =>
        api.webhooks.delete({ params: { webhook_id: webhookId } }),
      /** POST /v1/webhooks/{webhook_id}/rotate_secret */
      rotateSecret: (webhookId: string) =>
        api.webhooks.rotate_secret({ params: { webhook_id: webhookId } }),
    },
    audit: {
      /** GET /v1/audit */
      list: (options: { cursor?: string; limit?: number } = {}) =>
        api.audit.list({
          query: {
            ...(options.cursor !== undefined && { cursor: options.cursor }),
            limit: String(options.limit ?? 50),
          },
        }),
      /** Iterate over GET /v1/audit */
      iterate: (options: { cursor?: string; limit?: number } = {}) =>
        api.audit.iterate({
          ...(options.cursor !== undefined && { cursor: options.cursor }),
          limit: options.limit ?? 50,
        }),
    },
    jobs: {
      result: api.jobs.result,
      watch: api.jobs.watch,
      /** GET /v1/jobs */
      list: (
        options: { cursor?: string; limit?: number; projectId?: string } = {},
      ) =>
        api.jobs.list({
          query: {
            ...(options.cursor !== undefined && { cursor: options.cursor }),
            limit: String(options.limit ?? 50),
            ...((options.projectId ?? projectId) !== undefined && {
              project_id: options.projectId ?? projectId,
            }),
          },
        }),
      /** Iterate over GET /v1/jobs */
      iterate: (
        options: { cursor?: string; limit?: number; projectId?: string } = {},
      ) =>
        api.jobs.iterate({
          ...(options.cursor !== undefined && { cursor: options.cursor }),
          limit: options.limit ?? 50,
          ...((options.projectId ?? projectId) !== undefined && {
            project_id: options.projectId ?? projectId,
          }),
        }),
      /** GET /v1/jobs/{job_id} */
      get: (jobId: string) => api.jobs.get({ params: { job_id: jobId } }),
      /** DELETE /v1/jobs/{job_id} */
      delete: (jobId: string) => api.jobs.delete({ params: { job_id: jobId } }),
      /** GET /v1/jobs/{job_id}/downloads */
      listDownloads: (jobId: string) =>
        api.jobs.list_downloads({ params: { job_id: jobId } }),
      /** POST /v1/jobs/{job_id}/cancel */
      cancel: (jobId: string) => api.jobs.cancel({ params: { job_id: jobId } }),
      /** POST /v1/jobs/{job_id}/retry */
      retry: (jobId: string) => api.jobs.retry({ params: { job_id: jobId } }),
      /** POST /v1/jobs/bulk-delete */
      deleteMany: (
        input: Input<Parameters<typeof api.jobs.delete_many>[0]["payload"]>,
      ) =>
        api.jobs.delete_many({
          payload: encode(input) as Parameters<
            typeof api.jobs.delete_many
          >[0]["payload"],
        }),
      /** POST /v1/jobs/{job_id}/support_grants */
      grantSupport: (
        jobId: string,
        input: Input<Parameters<typeof api.jobs.grant_support>[0]["payload"]>,
      ) =>
        api.jobs.grant_support({
          params: { job_id: jobId },
          payload: encode(input) as Parameters<
            typeof api.jobs.grant_support
          >[0]["payload"],
        }),
      /** GET /v1/jobs/{job_id}/support_grants */
      listSupportGrants: (jobId: string) =>
        api.jobs.list_support_grants({ params: { job_id: jobId } }),
      /** POST /v1/jobs/{job_id}/support_grants/{grant_id}/end */
      endSupportGrant: (jobId: string, grantId: string) =>
        api.jobs.end_support_grant({
          params: { job_id: jobId, grant_id: grantId },
        }),
    },
    credits: {
      /** GET /v1/credits */
      balance: () => api.credits.balance(),
      /** GET /v1/credits/entries */
      listEntries: (options: { cursor?: string; limit?: number } = {}) =>
        api.credits.list_entries({
          query: {
            ...(options.cursor !== undefined && { cursor: options.cursor }),
            limit: String(options.limit ?? 50),
          },
        }),
      /** Iterate over GET /v1/credits/entries */
      iterateEntries: (options: { cursor?: string; limit?: number } = {}) =>
        api.credits.iterate_entries({
          ...(options.cursor !== undefined && { cursor: options.cursor }),
          limit: options.limit ?? 50,
        }),
      /** GET /v1/credits/usage */
      listUsage: (
        options: {
          cursor?: string;
          limit?: number;
          projectId?: string;
          jobId?: string;
        } = {},
      ) =>
        api.credits.list_usage({
          query: {
            ...(options.cursor !== undefined && { cursor: options.cursor }),
            limit: String(options.limit ?? 50),
            ...((options.projectId ?? projectId) !== undefined && {
              project_id: options.projectId ?? projectId,
            }),
            ...(options.jobId !== undefined && { job_id: options.jobId }),
          },
        }),
      /** Iterate over GET /v1/credits/usage */
      iterateUsage: (
        options: {
          cursor?: string;
          limit?: number;
          projectId?: string;
          jobId?: string;
        } = {},
      ) =>
        api.credits.iterate_usage({
          ...(options.cursor !== undefined && { cursor: options.cursor }),
          limit: options.limit ?? 50,
          ...((options.projectId ?? projectId) !== undefined && {
            project_id: options.projectId ?? projectId,
          }),
          ...(options.jobId !== undefined && { job_id: options.jobId }),
        }),
    },
    billing: {
      /** POST /v1/billing/subscribe */
      takeTeamPlan: () => api.billing.take_team_plan(),
      /** POST /v1/billing/cancel */
      leaveTeamPlan: () => api.billing.leave_team_plan(),
      /** POST /v1/billing/credit_purchases */
      buyCredits: () => api.billing.buy_credits(),
      /** POST /v1/billing/portal */
      openPortal: () => api.billing.open_portal(),
      /** GET /v1/billing/seats */
      listSeats: () => api.billing.list_seats(),
    },
    realtime: {
      /** POST /v1/realtime/tickets */
      createTicket: () => api.realtime.create_ticket(),
    },
  };
}
