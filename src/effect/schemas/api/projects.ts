// Generated from the Felix public contract.
import { Schema, Struct } from "effect";
import { HttpApiEndpoint, HttpApiGroup, OpenApi } from "effect/http-api";
import { ProjectRole } from "../access.js";
import { NotFound, PermissionDenied } from "../errors.js";
import { Id } from "../ids.js";
import { ListPage, ListQuery } from "../lists.js";
import { access } from "./access-rule.js";
import { Label, Timestamp } from "./common.js";
import { Member } from "./members.js";
export const Project = Schema.Struct({
  id: Id,
  name: Label,
  shared_role: Schema.NullOr(ProjectRole),
  caller_role: ProjectRole,
  grantable_role: Schema.NullOr(ProjectRole),
  erase_after: Schema.NullOr(Timestamp),
  created_at: Timestamp,
}).annotate({ identifier: "Project" });
export const ProjectInput = Schema.Struct({ name: Label }).annotate({
  identifier: "ProjectInput",
});
export const ProjectUpdate = Schema.Struct({
  name: Schema.optionalKey(Label),
  shared_role: Schema.optionalKey(Schema.NullOr(ProjectRole)),
}).annotate({ identifier: "ProjectUpdate" });
export const ProjectMember = Schema.Struct({
  ...Struct.pick(Member.fields, [
    "user_id",
    "email",
    "first_name",
    "last_name",
  ]),
  role: ProjectRole,
}).annotate({ identifier: "ProjectMember" });
export const ProjectMemberInput = Schema.Struct({ role: ProjectRole }).annotate(
  {
    identifier: "ProjectMemberInput",
  },
);
export const ProjectListQuery = Schema.Struct({
  ...ListQuery.fields,
  being_deleted: Schema.optionalKey(Schema.Literal("true")),
});
const projectParams = { project_id: Id };
const projectMemberParams = { project_id: Id, user_id: Id };
const managers = access({
  project_role: "manage",
  permission_for_all: "projects:manage-all",
});
export const ProjectsGroup = HttpApiGroup.make("projects")
  .add(
    HttpApiEndpoint.get("list", "/projects", {
      query: ProjectListQuery,
      success: ListPage(Project),
    }).annotateMerge(access({ permission_for_all: "projects:manage-all" })),
  )
  .add(
    HttpApiEndpoint.post("create", "/projects", {
      payload: ProjectInput,
      success: Project,
      error: PermissionDenied,
    })
      .annotateMerge(access({ permission: "projects:create" }))
      .annotateMerge(
        OpenApi.annotations({
          description:
            "Not safe to send twice: sent again after its answer is lost, it makes a second project.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.get("get", "/projects/:project_id", {
      params: projectParams,
      success: Project,
      error: NotFound,
    }).annotateMerge(
      access({
        project_role: "view",
        permission_for_all: "projects:manage-all",
      }),
    ),
  )
  .add(
    HttpApiEndpoint.patch("update", "/projects/:project_id", {
      params: projectParams,
      payload: ProjectUpdate,
      success: Project,
      error: [PermissionDenied, NotFound],
    })
      .annotateMerge(managers)
      .annotateMerge(
        OpenApi.annotations({
          description:
            "A change that leaves the caller unable to see the project, such as un-sharing one they are not in, is saved and answered `not_found`, as a read of it then is.",
        }),
      ),
  )
  .add(
    HttpApiEndpoint.delete("delete", "/projects/:project_id", {
      params: projectParams,
      success: Project,
      error: [PermissionDenied, NotFound],
    }).annotateMerge(managers),
  )
  .add(
    HttpApiEndpoint.post(
      "cancel_deletion",
      "/projects/:project_id/cancel_deletion",
      {
        params: projectParams,
        success: Project,
        error: [PermissionDenied, NotFound],
      },
    ).annotateMerge(managers),
  )
  .add(
    HttpApiEndpoint.get("list_members", "/projects/:project_id/members", {
      params: projectParams,
      success: Schema.Array(ProjectMember),
      error: NotFound,
    }).annotateMerge(
      access({
        project_role: "view",
        permission_for_all: "projects:manage-all",
      }),
    ),
  )
  .add(
    HttpApiEndpoint.put(
      "set_member",
      "/projects/:project_id/members/:user_id",
      {
        params: projectMemberParams,
        payload: ProjectMemberInput,
        success: ProjectMember,
        error: [PermissionDenied, NotFound],
      },
    ).annotateMerge(managers),
  )
  .add(
    HttpApiEndpoint.delete(
      "remove_member",
      "/projects/:project_id/members/:user_id",
      {
        params: projectMemberParams,
        error: [PermissionDenied, NotFound],
      },
    ).annotateMerge(managers),
  );
