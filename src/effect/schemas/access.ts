// Generated from the Felix public contract.
import { Schema } from "effect";
export const Permission = Schema.Literals([
  "jobs:run",
  "projects:create",
  "members:read",
  "usage:read",
  "keys:create-own",
  "jobs:read-all",
  "jobs:manage-all",
  "projects:manage-all",
  "keys:manage-all",
  "members:manage",
  "roles:manage",
  "webhooks:manage",
  "audit:read",
  "support:grant-access",
  "organisation:settings",
  "billing:manage",
  "organisation:own",
]);
export type Permission = typeof Permission.Type;
export const ProjectRole = Schema.Literals(["view", "contribute", "manage"]);
export type ProjectRole = typeof ProjectRole.Type;
