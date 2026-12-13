// Generated from the Felix public contract.
import { Schema } from "effect";
import { Id } from "./ids.js";
import { RunOutcome } from "./jobs.js";
const count = Schema.Int.check(Schema.isGreaterThanOrEqualTo(0));
export const JobEndedOutcome = Schema.Literals([
  "refused",
  ...RunOutcome.literals,
]);
export type JobEndedOutcome = typeof JobEndedOutcome.Type;
export const JobProgress = Schema.Struct({
  job_id: Id,
  run: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  parts_done: count,
  part_count: count,
});
export const JobEnded = Schema.Struct({
  job_id: Id,
  run: Schema.Int.check(Schema.isGreaterThanOrEqualTo(1)),
  outcome: JobEndedOutcome,
});
