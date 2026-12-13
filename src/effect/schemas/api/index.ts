// Generated from the Felix public contract.
import {
  HttpApi,
  HttpApiMiddleware,
  HttpApiSecurity,
  OpenApi,
} from "effect/http-api";
import {
  InternalError,
  InvalidRequest,
  OrganisationBeingDeleted,
  PermissionDenied,
  RateLimited,
  Unauthenticated,
  Unavailable,
} from "../errors.js";
import { ApiKeysGroup } from "./api-keys.js";
import { AuditGroup } from "./audit.js";
import { BillingGroup } from "./billing.js";

import { CreditsGroup } from "./credits.js";
import { JobsGroup } from "./jobs.js";
import { MeGroup } from "./me.js";
import { MembersGroup } from "./members.js";
import { OrganisationGroup } from "./organisation.js";
import { ProjectsGroup } from "./projects.js";
import { RealtimeGroup } from "./realtime.js";
import { RolesGroup } from "./roles.js";
import { SearchGroup } from "./search.js";
import { WebhooksGroup } from "./webhooks.js";
export class Authentication extends HttpApiMiddleware.Service<
  Authentication,
  {}
>()("felix-sdk/api/index/Authentication", {
  security: { bearer: HttpApiSecurity.bearer },
  error: [
    InvalidRequest,
    Unauthenticated,
    PermissionDenied,
    RateLimited,
    InternalError,
    Unavailable,
    OrganisationBeingDeleted,
  ],
}) {}
export const Api = HttpApi.make("felix")
  .add(MeGroup)
  .add(OrganisationGroup)
  .add(MembersGroup)
  .add(RolesGroup)
  .add(ProjectsGroup)
  .add(ApiKeysGroup)
  .add(WebhooksGroup)
  .add(AuditGroup)
  .add(JobsGroup)
  .add(SearchGroup)
  .add(CreditsGroup)
  .add(BillingGroup)
  .add(RealtimeGroup)
  .middleware(Authentication)
  .prefix("/v1")
  .annotateMerge(OpenApi.annotations({ title: "Felix API", version: "1" }));
