import { HttpApiClient } from "effect/http-api";
import { Api } from "./schemas/api/index.js";
export { Api };
export * from "./schemas/errors.js";
export * from "./schemas/ids.js";
export * from "./schemas/jobs.js";
export * from "./schemas/results.js";
export * from "./schemas/events.js";
export * from "./schemas/realtime.js";
export * from "./schemas/webhooks.js";
export * from "./schemas/access.js";
export * from "./schemas/billing.js";
export * from "./schemas/key-scopes.js";
export * from "./schemas/lists.js";
export * from "./schemas/pages.js";

/** Build the Effect-native client. Supply an HttpClient layer to select the transport. */
export const makeClient = (options: Parameters<typeof HttpApiClient.make>[1]) =>
  HttpApiClient.make(Api, options);
export * from "./schemas/api/api-keys.js";
export * from "./schemas/api/audit.js";
export * from "./schemas/api/billing.js";
export * from "./schemas/api/common.js";
export * from "./schemas/api/credits.js";
export * from "./schemas/api/jobs.js";
export * from "./schemas/api/me.js";
export * from "./schemas/api/members.js";
export * from "./schemas/api/organisation.js";
export * from "./schemas/api/projects.js";
export * from "./schemas/api/realtime.js";
export * from "./schemas/api/roles.js";
export * from "./schemas/api/search.js";
export * from "./schemas/api/webhooks.js";
