// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { Permission } from "../access.js";
import { Plan } from "../billing.js";
import { Id, OrganisationId } from "../ids.js";
import { access } from "./access-rule.js";
import { Label } from "./common.js";
export const Me = Schema.Struct({
  user: Schema.Struct({
    id: Id,
    email: Schema.String,
    first_name: Schema.NullOr(Schema.String),
    last_name: Schema.NullOr(Schema.String),
  }),
  organisation: Schema.Struct({
    id: OrganisationId,
    name: Schema.NullOr(Schema.String),
    plan: Plan,
  }),
  role_id: Id,
  role_name: Label,
  permissions: Schema.UniqueArray(Permission),
}).annotate({ identifier: "Me" });
export const MeGroup = HttpApiGroup.make("me").add(
  HttpApiEndpoint.get("get", "/me", { success: Me }).annotateMerge(access({})),
);
