// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { Plan } from "../billing.js";
import {
  FreshSignInRequired,
  JobsWouldBeDeleted,
  PermissionDenied,
} from "../errors.js";
import { OrganisationId } from "../ids.js";
import { access } from "./access-rule.js";
import { Label, Timestamp } from "./common.js";
export const RetentionDays = Schema.Int.check(
  Schema.isBetween({ minimum: 1, maximum: 7 }),
);
export const CreditWarningPercent = Schema.Int.check(
  Schema.isBetween({ minimum: 1, maximum: 100 }),
);
export const Organisation = Schema.Struct({
  id: OrganisationId,
  name: Schema.NullOr(Schema.String),
  plan: Plan,
  retention_days: RetentionDays,
  credit_warning_percent: CreditWarningPercent,
  left_team_plan_at: Schema.NullOr(Timestamp),
  suspension_reason: Schema.NullOr(Schema.String),
  erase_after: Schema.NullOr(Timestamp),
}).annotate({ identifier: "Organisation" });
export const OrganisationSettings = Schema.Struct({
  name: Schema.optionalKey(Label),
  retention_days: Schema.optionalKey(RetentionDays),
  credit_warning_percent: Schema.optionalKey(CreditWarningPercent),
  confirm_jobs_deleted: Schema.optionalKey(
    Schema.Int.check(Schema.isGreaterThanOrEqualTo(0)),
  ),
}).annotate({ identifier: "OrganisationSettings" });
export const OrganisationGroup = HttpApiGroup.make("organisation")
  .add(
    HttpApiEndpoint.get("get", "/organisation", {
      success: Organisation,
    }).annotateMerge(access({})),
  )
  .add(
    HttpApiEndpoint.patch("update", "/organisation", {
      payload: OrganisationSettings,
      success: Organisation,
      error: [PermissionDenied, FreshSignInRequired, JobsWouldBeDeleted],
    }).annotateMerge(access({ permission: "organisation:settings" })),
  )
  .add(
    HttpApiEndpoint.delete("delete", "/organisation", {
      success: Organisation,
      error: [PermissionDenied, FreshSignInRequired],
    }).annotateMerge(
      access({ permission: "organisation:own", fresh_sign_in: true }),
    ),
  )
  .add(
    HttpApiEndpoint.post("cancel_deletion", "/organisation/cancel_deletion", {
      success: Organisation,
      error: PermissionDenied,
    }).annotateMerge(access({ permission: "organisation:own" })),
  );
