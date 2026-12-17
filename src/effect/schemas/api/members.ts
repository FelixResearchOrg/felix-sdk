// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";
import {
  AlreadyMember,
  DirectoryManaged,
  FreshSignInRequired,
  LastOwner,
  NotFound,
  PermissionDenied,
  TeamPlanRequired,
} from "../errors.js";
import { Id } from "../ids.js";
import { ListPage, ListQuery } from "../lists.js";
import { access } from "./access-rule.js";
import { Email, Timestamp } from "./common.js";
export const Member = Schema.Struct({
  user_id: Id,
  email: Schema.String,
  first_name: Schema.NullOr(Schema.String),
  last_name: Schema.NullOr(Schema.String),
  role_id: Id,
  joined_at: Timestamp,
}).annotate({ identifier: "Member" });
export const MemberUpdate = Schema.Struct({ role_id: Id }).annotate({
  identifier: "MemberUpdate",
});
export const Invitation = Schema.Struct({
  email: Email,
  role_id: Id,
}).annotate({ identifier: "Invitation" });
const memberParams = { user_id: Id };
const changers = {
  key_scopes: ["members:write"],
  permission: "members:manage",
  within_reach: true,
  fresh_sign_in: true,
} as const;
export const MembersGroup = HttpApiGroup.make("members")
  .add(
    HttpApiEndpoint.get("list", "/members", {
      query: ListQuery,
      success: ListPage(Member),
      error: PermissionDenied,
    }).annotateMerge(access({ permission: "members:read" })),
  )
  .add(
    HttpApiEndpoint.post("invite", "/members/invitations", {
      payload: Invitation,
      error: [
        PermissionDenied,
        FreshSignInRequired,
        NotFound,
        TeamPlanRequired,
        AlreadyMember,
      ],
    })
      .annotateMerge(access(changers))
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Inviting an email again with the same role, while its invitation is pending, sends nothing and answers as done, so a request whose answer was lost is safe to send again. Invitation emails are capped for each organisation each day; past the cap the answer is `429 rate_limited`.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.patch("update", "/members/:user_id", {
      params: memberParams,
      payload: MemberUpdate,
      success: Member,
      error: [PermissionDenied, FreshSignInRequired, NotFound, LastOwner],
    })
      .annotateMerge(access(changers))
      .annotateMerge(
        OpenApi.annotations({
          description:
            "A `503 unavailable` can follow a change that was made; sending the same change again is safe.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.delete("remove", "/members/:user_id", {
      params: memberParams,
      error: [
        PermissionDenied,
        FreshSignInRequired,
        NotFound,
        LastOwner,
        DirectoryManaged,
      ],
    })
      .annotateMerge(access({ ...changers, self_without_permission: true }))
      .annotateMerge(
        OpenApi.annotations({
          description:
            "A `503 unavailable` can follow a removal that was made; sending the same removal again is safe.",
        }),
      ),
  );
