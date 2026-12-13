// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { InvalidRequest, PermissionDenied } from "../errors.js";
import { Id } from "../ids.js";
import { ListPage, ListQuery } from "../lists.js";
import { access } from "./access-rule.js";
import { Timestamp } from "./common.js";
export const AuditActor = Schema.Union([
  Schema.Struct({ kind: Schema.Literal("member"), user_id: Id }),
  Schema.Struct({ kind: Schema.Literal("api_key"), api_key_id: Id }),
  Schema.Struct({ kind: Schema.Literals(["staff", "service"]) }),
]).annotate({ identifier: "AuditActor" });
export const AuditEntry = Schema.Struct({
  id: Id,
  created_at: Timestamp,
  actor: AuditActor,
  action: Schema.String,
  target_kind: Schema.NullOr(Schema.String),
  target_id: Schema.NullOr(Schema.String),
  ip_address: Schema.NullOr(Schema.String),
  detail: Schema.NullOr(Schema.Json),
}).annotate({ identifier: "AuditEntry" });
export const AuditGroup = HttpApiGroup.make("audit").add(
  HttpApiEndpoint.get("list", "/audit_entries", {
    query: ListQuery,
    success: ListPage(AuditEntry),
    error: [InvalidRequest, PermissionDenied],
  }).annotateMerge(access({ permission: "audit:read" })),
);
