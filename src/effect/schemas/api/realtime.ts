// Generated from the Felix public contract.
import { Schema } from "effect";
import { HttpApiEndpoint, HttpApiGroup } from "effect/http-api";
import { access } from "./access-rule.js";
import { Timestamp } from "./common.js";
export const RealtimeTicket = Schema.Struct({
  ticket: Schema.String,
  expires_at: Timestamp,
}).annotate({ identifier: "RealtimeTicket" });
export const RealtimeGroup = HttpApiGroup.make("realtime").add(
  HttpApiEndpoint.post("create_ticket", "/realtime/tickets", {
    success: RealtimeTicket,
  }).annotateMerge(access({})),
);
