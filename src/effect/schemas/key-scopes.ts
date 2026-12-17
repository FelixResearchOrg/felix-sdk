// Generated from the Felix public contract.
import { Schema } from "effect";
export const KeyScope = Schema.Literals([
  "ocr",
  "embed",
  "index",
  "search",
  "members:write",
  "webhooks:write",
]);
export type KeyScope = typeof KeyScope.Type;
const managementScopes: ReadonlySet<KeyScope> = new Set([
  "members:write",
  "webhooks:write",
]);
export const uploadScopes = [
  "ocr",
  "embed",
] as const satisfies ReadonlyArray<KeyScope>;
export const jobScopes = [
  ...uploadScopes,
  "index",
] as const satisfies ReadonlyArray<KeyScope>;
export const isManagementScope = (scope: KeyScope): boolean =>
  managementScopes.has(scope);
