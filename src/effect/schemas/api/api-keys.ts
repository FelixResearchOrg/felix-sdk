// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { ProjectRole } from "../access.js";
import { FreshSignInRequired, NotFound, PermissionDenied } from "../errors.js";
import { Id } from "../ids.js";
import { KeyScope } from "../key-scopes.js";
import { ListPage, ListQuery } from "../lists.js";
import { access } from "./access-rule.js";
import { Label, Timestamp } from "./common.js";
export const ApiKeyProject = Schema.Struct({
  project_id: Id,
  role: ProjectRole,
}).annotate({
  identifier: "ApiKeyProject",
});
const apiKeyFields = {
  id: Id,
  name: Label,
  prefix: Schema.String,
  scopes: Schema.UniqueArray(KeyScope),
  projects: Schema.Array(ApiKeyProject),
  created_by: Id,
  expires_at: Schema.NullOr(Timestamp),
  last_used_at: Schema.NullOr(Timestamp),
  revoked_at: Schema.NullOr(Timestamp),
  created_at: Timestamp,
};
export const ApiKey = Schema.Struct(apiKeyFields).annotate({
  identifier: "ApiKey",
});
export const NewApiKey = Schema.Struct({
  ...apiKeyFields,
  value: Schema.String,
}).annotate({
  identifier: "NewApiKey",
});
export const keyProjectsAtMost = 1000;
export const ApiKeyInput = Schema.Struct({
  name: Label,
  scopes: Schema.UniqueArray(KeyScope).check(Schema.isMinLength(1)),
  projects: Schema.Array(ApiKeyProject).check(
    Schema.isMaxLength(keyProjectsAtMost),
  ),
  expires_at: Schema.optionalKey(Timestamp),
}).annotate({ identifier: "ApiKeyInput" });
export const ApiKeyListQuery = Schema.Struct({
  ...ListQuery.fields,
  created_by: Schema.optionalKey(Id),
  active: Schema.optionalKey(Schema.Literal("true")),
});
export const ApiKeysGroup = HttpApiGroup.make("api_keys")
  .add(
    HttpApiEndpoint.get("access", "/access", {
      success: Schema.Struct({
        scopes: Schema.UniqueArray(KeyScope),
        projects: Schema.Array(
          Schema.Struct({ ...ApiKeyProject.fields, name: Label }),
        ),
      }),
      error: PermissionDenied,
    }).annotateMerge(access({ key_only: true, key_scopes: KeyScope.literals })),
  )
  .add(
    HttpApiEndpoint.get("list", "/api_keys", {
      query: ApiKeyListQuery,
      success: ListPage(ApiKey),
      error: PermissionDenied,
    }).annotateMerge(
      access({
        permission: "keys:create-own",
        own_only: true,
        permission_for_all: "keys:manage-all",
      }),
    ),
  )
  .add(
    HttpApiEndpoint.post("create", "/api_keys", {
      payload: ApiKeyInput,
      success: NewApiKey,
      error: [PermissionDenied, FreshSignInRequired, NotFound],
    }).annotateMerge(
      access({ permission: "keys:create-own", fresh_sign_in: true }),
    ),
  )
  .add(
    HttpApiEndpoint.post("revoke", "/api_keys/:api_key_id/revoke", {
      params: { api_key_id: Id },
      success: ApiKey,
      error: [PermissionDenied, NotFound],
    }).annotateMerge(
      access({
        permission: "keys:create-own",
        own_only: true,
        permission_for_all: "keys:manage-all",
      }),
    ),
  );
