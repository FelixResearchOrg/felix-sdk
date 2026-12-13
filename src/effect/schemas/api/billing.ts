// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { Credits } from "../billing.js";
import {
  AlreadyOnTeamPlan,
  FreshSignInRequired,
  NoBillingAccount,
  PermissionDenied,
  TeamPlanRequired,
  Unavailable,
} from "../errors.js";
import { Id } from "../ids.js";
import { access } from "./access-rule.js";
import { Organisation } from "./organisation.js";
export const StripeHandOff = Schema.Struct({ url: Schema.String }).annotate({
  identifier: "StripeHandOff",
});
export const Seat = Schema.Struct({
  id: Id,
  user_id: Schema.NullOr(Id),
  monthly_credits: Credits,
}).annotate({ identifier: "Seat" });
const billing = access({ permission: "billing:manage" });
export const BillingGroup = HttpApiGroup.make("billing")
  .add(
    HttpApiEndpoint.post("take_team_plan", "/billing/team_plan", {
      success: StripeHandOff,
      error: [PermissionDenied, AlreadyOnTeamPlan, Unavailable],
    }).annotateMerge(access({ permission: "organisation:own" })),
  )
  .add(
    HttpApiEndpoint.post("leave_team_plan", "/billing/leave_team_plan", {
      success: Organisation,
      error: [
        PermissionDenied,
        FreshSignInRequired,
        TeamPlanRequired,
        Unavailable,
      ],
    }).annotateMerge(
      access({ permission: "organisation:own", fresh_sign_in: true }),
    ),
  )
  .add(
    HttpApiEndpoint.post("buy_credits", "/billing/credit_purchases", {
      success: StripeHandOff,
      error: [PermissionDenied, Unavailable],
    }).annotateMerge(billing),
  )
  .add(
    HttpApiEndpoint.post("open_portal", "/billing/portal", {
      success: StripeHandOff,
      error: [PermissionDenied, NoBillingAccount, Unavailable],
    }).annotateMerge(billing),
  )
  .add(
    HttpApiEndpoint.get("list_seats", "/seats", {
      success: Schema.Array(Seat),
      error: [PermissionDenied, TeamPlanRequired],
    }).annotateMerge(access({ permission: "usage:read" })),
  );
