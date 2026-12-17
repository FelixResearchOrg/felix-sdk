// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { CreditEntryKind, Credits } from "../billing.js";
import { PermissionDenied } from "../errors.js";
import { Id } from "../ids.js";
import { JobKind, Model, RunOutcome } from "../jobs.js";
import { ListPage, ListQuery } from "../lists.js";
import { access } from "./access-rule.js";
import { Timestamp } from "./common.js";
export const CreditBalance = Schema.Struct({
  shared: Credits,
  own: Schema.NullOr(Credits),
}).annotate({ identifier: "CreditBalance" });
export const CreditEntry = Schema.Struct({
  id: Id,
  kind: CreditEntryKind,
  amount: Credits,
  seat_id: Schema.NullOr(Id),
  from_seat_id: Schema.NullOr(Id),
  user_id: Schema.NullOr(Id),
  created_at: Timestamp,
}).annotate({ identifier: "CreditEntry" });
export const UsageRecord = Schema.Struct({
  id: Id,
  job_id: Id,
  run: Schema.Int,
  project_id: Id,
  kind: JobKind,
  model: Model,
  outcome: RunOutcome,
  pages: Schema.Int,
  failed_pages: Schema.Int,
  tokens: Schema.Int,
  user_id: Id,
  api_key_id: Schema.NullOr(Id),
  credits_charged: Credits,
  started_at: Timestamp,
  ended_at: Timestamp,
}).annotate({ identifier: "UsageRecord" });
export const UsageQuery = Schema.Struct({
  ...ListQuery.fields,
  project_id: Schema.optionalKey(Id),
  job_id: Schema.optionalKey(Id),
});
const readers = access({ permission: "usage:read" });
export const CreditsGroup = HttpApiGroup.make("credits")
  .add(
    HttpApiEndpoint.get("balance", "/credits", {
      success: CreditBalance,
      error: PermissionDenied,
    }).annotateMerge(readers),
  )
  .add(
    HttpApiEndpoint.get("list_entries", "/credits/entries", {
      query: ListQuery,
      success: ListPage(CreditEntry),
      error: PermissionDenied,
    }).annotateMerge(readers),
  )
  .add(
    HttpApiEndpoint.get("list_usage", "/credits/usage", {
      query: UsageQuery,
      success: ListPage(UsageRecord),
      error: PermissionDenied,
    }).annotateMerge(readers),
  );
