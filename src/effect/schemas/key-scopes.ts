// Generated from the Felix public contract.
import { Schema } from "effect";
export const KeyScope = Schema.Literals([
  "ocr",
  "embed",
  "search",
  "members:write",
  "webhooks:write",
]);
export type KeyScope = typeof KeyScope.Type;
const managementScopes: ReadonlySet<KeyScope> = new Set([
  "members:write",
  "webhooks:write",
]);
export const jobScopes = [
  "ocr",
  "embed",
] as const satisfies ReadonlyArray<KeyScope>;
export const isManagementScope = (scope: KeyScope): boolean =>
  managementScopes.has(scope);
