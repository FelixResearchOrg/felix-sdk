// Generated from the Felix public contract.
import { Schema } from "effect";
import { Timestamp } from "./api/common.js";
import { ErrorCode } from "./errors.js";
import { JobEnded, JobProgress } from "./events.js";
import { Id } from "./ids.js";
const jobs = { channel: Schema.Literal("jobs") };
const connection = { channel: Schema.Literal("connection") };
export const RealtimeRequest = Schema.Union([
  Schema.Struct({
    ...jobs,
    action: Schema.Literals(["subscribe", "unsubscribe"]),
    job_id: Id,
  }),
  Schema.Struct({ ...connection, action: Schema.Literal("ping") }),
]).annotate({ identifier: "RealtimeRequest" });
export type RealtimeRequest = typeof RealtimeRequest.Type;
export const RealtimeMessage = Schema.Union([
  Schema.Struct({ ...jobs, type: Schema.Literal("subscribed"), job_id: Id }),
  Schema.Struct({
    ...jobs,
    type: Schema.Literal("unsubscribed"),
    job_id: Id,
    reason: Schema.Literals(["asked", "not_found", "access_ended"]),
  }),
  Schema.Struct({
    ...jobs,
    type: Schema.Literal("job.progress"),
    ...JobProgress.fields,
  }),
  Schema.Struct({
    ...jobs,
    type: Schema.Literal("job.ended"),
    ...JobEnded.fields,
  }),
  Schema.Struct({
    ...jobs,
    type: Schema.Literal("error"),
    job_id: Id,
    code: ErrorCode,
    detail: Schema.String,
  }),
  Schema.Struct({ ...connection, type: Schema.Literal("pong") }),
  Schema.Struct({
    ...connection,
    type: Schema.Literal("error"),
    code: ErrorCode,
    detail: Schema.String,
  }),
  Schema.Struct({
    ...connection,
    type: Schema.Literal("connection_ends"),
    at: Timestamp,
  }),
]).annotate({ identifier: "RealtimeMessage" });
export type RealtimeMessage = typeof RealtimeMessage.Type;
