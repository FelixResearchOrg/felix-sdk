// Generated from the Felix public contract.
import { Context } from "effect";
import { OpenApi } from "effect/http-api";
import type { Permission, ProjectRole } from "../access.js";
import { isManagementScope, type KeyScope } from "../key-scopes.js";
export interface AccessRule {
  readonly key_only?: true;
  readonly key_scopes?: ReadonlyArray<KeyScope>;
  readonly permission?: Permission;
  readonly project_role?: ProjectRole;
  readonly permission_for_all?: Permission;
  readonly own_only?: true;
  readonly others_project_role?: ProjectRole;
  readonly self_without_permission?: true;
  readonly within_reach?: true;
  readonly fresh_sign_in?: true;
  readonly creates_work?: true;
  readonly fresh_copy_for_keys?: true;
}
export class Access extends Context.Service<Access, AccessRule>()(
  "felix-sdk/api/access-rule/Access",
) {}
export const access = (written: Omit<AccessRule, "fresh_copy_for_keys">) => {
  const rule: AccessRule =
    !written.key_only && written.key_scopes?.some(isManagementScope)
      ? { ...written, fresh_copy_for_keys: true }
      : written;
  return Context.make(Access, rule).pipe(
    Context.add(OpenApi.Transform, (operation) => ({
      ...operation,
      "x-access": rule,
    })),
  );
};
