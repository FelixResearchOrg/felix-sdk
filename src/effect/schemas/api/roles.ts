// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { Permission } from "../access.js";
import {
  BuiltInRoleUnchangeable,
  FreshSignInRequired,
  LastOwner,
  NotFound,
  PermissionDenied,
  RoleInUse,
  RoleNameTaken,
} from "../errors.js";
import { Id } from "../ids.js";
import { access } from "./access-rule.js";
import { Label } from "./common.js";
const Permissions = Schema.UniqueArray(Permission);
export const Role = Schema.Struct({
  id: Id,
  name: Label,
  built_in: Schema.Boolean,
  permissions: Permissions,
}).annotate({ identifier: "Role" });
export const RoleInput = Schema.Struct({
  name: Label,
  permissions: Permissions,
}).annotate({
  identifier: "RoleInput",
});
const roleParams = { role_id: Id };
const builders = access({
  permission: "roles:manage",
  within_reach: true,
  fresh_sign_in: true,
});
export const RolesGroup = HttpApiGroup.make("roles")
  .add(
    HttpApiEndpoint.get("list", "/roles", {
      success: Schema.Array(Role),
      error: PermissionDenied,
    }).annotateMerge(access({ permission: "members:read" })),
  )
  .add(
    HttpApiEndpoint.post("create", "/roles", {
      payload: RoleInput,
      success: Role,
      error: [PermissionDenied, FreshSignInRequired, RoleNameTaken],
    }).annotateMerge(builders),
  )
  .add(
    HttpApiEndpoint.put("update", "/roles/:role_id", {
      params: roleParams,
      payload: RoleInput,
      success: Role,
      error: [
        PermissionDenied,
        FreshSignInRequired,
        NotFound,
        BuiltInRoleUnchangeable,
        RoleNameTaken,
        LastOwner,
      ],
    }).annotateMerge(builders),
  )
  .add(
    HttpApiEndpoint.delete("delete", "/roles/:role_id", {
      params: roleParams,
      error: [
        PermissionDenied,
        FreshSignInRequired,
        NotFound,
        BuiltInRoleUnchangeable,
        RoleInUse,
      ],
    }).annotateMerge(
      access({ permission: "roles:manage", fresh_sign_in: true }),
    ),
  );
