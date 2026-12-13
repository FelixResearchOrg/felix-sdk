// Generated from the Felix public contract.
import { Schema } from "effect";
import type { ErrorCode } from "./errors.js";

import type { PartFailureReason } from "./results.js";
export const JobKind = Schema.Literals(["ocr", "embedding", "indexing"]);
export type JobKind = typeof JobKind.Type;
export const OcrMediaType = Schema.Literals([
  "application/pdf",
  "image/png",
  "image/jpeg",
  "image/tiff",
  "image/heic",
]);
export type OcrMediaType = typeof OcrMediaType.Type;
export const OcrModel = Schema.Literals(["felix-ocr-1"]);
export type OcrModel = typeof OcrModel.Type;
export const EmbeddingModel = Schema.Literals(["felix-embed-1"]);
export type EmbeddingModel = typeof EmbeddingModel.Type;
export const Model = Schema.Literals([
  ...OcrModel.literals,
  ...EmbeddingModel.literals,
]);
export type Model = typeof Model.Type;
export const RunOutcome = Schema.Literals([
  "completed",
  "completed_with_errors",
  "failed",
  "cancelled",
]);
export type RunOutcome = typeof RunOutcome.Type;
export const EndedJobStatus = Schema.Literals([
  "refused",
  "expired",
  ...RunOutcome.literals,
]);
export type EndedJobStatus = typeof EndedJobStatus.Type;
export const ActiveJobStatus = Schema.Literals([
  "awaiting_upload",
  "checking",
  "queued",
  "running",
]);
export type ActiveJobStatus = typeof ActiveJobStatus.Type;
export const JobStatus = Schema.Literals([
  ...ActiveJobStatus.literals,
  ...EndedJobStatus.literals,
]);
export type JobStatus = typeof JobStatus.Type;
export const JobStatusReason = Schema.Literals([
  "insufficient_credits" satisfies ErrorCode,
  "unsupported_type",
  "encrypted",
  "unreadable" satisfies PartFailureReason,
  "empty",
  "empty_line",
  "line_too_long",
  "too_many_lines",
  "too_many_pages",
  "page_not_in_file",
  "every_page_failed",
  "indexing_failed",
  "source_unavailable",
  "stalled",
  "check_failed",
]);
export type JobStatusReason = typeof JobStatusReason.Type;
export const RunNumber = Schema.Int.check(Schema.isGreaterThanOrEqualTo(1));
