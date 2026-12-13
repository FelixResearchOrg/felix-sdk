// Generated from the Felix public contract.
import { Schema } from "effect";
import { Timestamp } from "./api/common.js";
import { JobEndedOutcome } from "./events.js";
import { Id } from "./ids.js";
export const webhookProgressPercents = [25, 50, 75] as const;
export const WebhookEvent = Schema.Union([
  Schema.Struct({
    type: Schema.Literal("job.ended"),
    timestamp: Timestamp,
    data: Schema.Struct({ job_id: Id, outcome: JobEndedOutcome }),
  }),
  Schema.Struct({
    type: Schema.Literal("job.progress"),
    timestamp: Timestamp,
    data: Schema.Struct({
      job_id: Id,
      percent: Schema.Literals(webhookProgressPercents),
    }),
  }),
]).annotate({ identifier: "WebhookEvent" });
export type WebhookEvent = typeof WebhookEvent.Type;
export const WebhookSecret = Schema.String.check(
  Schema.isPattern(/^whsec_[A-Za-z0-9+/]{32,88}={0,2}$/),
);
export type WebhookSecret = typeof WebhookSecret.Type;
export const WebhookUrlRefusal = Schema.Literals([
  "unparsable",
  "not_https",
  "credentials",
  "port",
  "ip_literal",
  "local_name",
]);
export type WebhookUrlRefusal = typeof WebhookUrlRefusal.Type;
