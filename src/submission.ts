import type { JobInput, JobHint, Job } from "./generated.js";
import { upload, type SignedForm } from "./storage.js";

type Input = Extract<JobInput, { kind: JobHint["kind"] }>;
type Source =
  | { file: Blob; texts?: never }
  | { kind: "embedding"; texts: readonly string[]; file?: never };
type FileOptions<T extends Input> = T extends Input
  ? Omit<T, "model" | "file_name" | "idempotency_key"> & {
      file_name?: string;
      idempotency_key?: string;
      payload?: never;
    } & Source
  : never;
export type FileJob = FileOptions<Input>;
const maxBytes = 200_000_000;

/** One input must always correspond to one row, even for duplicate strings. */
function lines(texts: readonly string[]) {
  if (!Array.isArray(texts) || !texts.length || texts.length > 10000)
    throw new RangeError("Provide 1 to 10,000 texts");
  let length = 0;
  for (const [i, line] of texts.entries()) {
    if (
      typeof line !== "string" ||
      !line.trim() ||
      /[\r\n]/.test(line) ||
      !line.isWellFormed() ||
      (i === 0 && line.startsWith("\ufeff"))
    )
      throw new TypeError(
        "Expected one nonblank UTF-8 line at texts[" + i + "]",
      );
    length += line.length + (i === 0 ? 0 : 1);
    if (length > maxBytes) throw new RangeError("Texts exceed 200 MB");
  }
  return new Blob([texts.join("\n")], { type: "text/plain" });
}

/** Validate input before warming capacity. Send metadata only to the API. */
export function prepare(options: FileJob) {
  const { kind, project_id } = options;
  if (
    "payload" in options ||
    !project_id?.trim() ||
    (kind !== "ocr" && kind !== "embedding")
  )
    throw new TypeError("Provide a project_id and kind without a payload");
  if ("texts" in options && (kind !== "embedding" || "file" in options))
    throw new TypeError("Provide either a file or embedding texts");
  const file =
    options.texts === undefined ? options.file : lines(options.texts);
  if (!(file instanceof Blob)) throw new TypeError("Expected a File or Blob");
  if (!file.size || file.size > maxBytes)
    throw new RangeError("Expected a nonempty file up to 200 MB");
  const file_name =
    options.file_name ??
    ("name" in file && typeof file.name === "string"
      ? file.name
      : kind === "ocr"
        ? "document"
        : "texts.txt");
  const idempotency_key = options.idempotency_key ?? crypto.randomUUID();
  const fields = { project_id, file_name, idempotency_key };
  if (
    kind === "embedding" &&
    ("pages" in options || "index_when_done" in options)
  )
    throw new TypeError("OCR options cannot be used for embeddings");
  const payload: Input =
    kind === "ocr"
      ? {
          ...fields,
          kind,
          model: "felix-ocr-1",
          ...(options.pages !== undefined && { pages: options.pages }),
          ...(options.index_when_done !== undefined && {
            index_when_done: options.index_when_done,
          }),
        }
      : { ...fields, kind, model: "felix-embed-1" };
  return { payload, file };
}

/** Carry the original key across an uncertain create without logging request data. */
export class SubmissionError extends Error {
  readonly _tag: string = "SubmissionError";
  readonly stage: "create" | "upload" = "create";
  readonly request_id?: string;
  constructor(
    readonly idempotency_key: string,
    cause: unknown,
    message = "Job creation unconfirmed. Reuse the same key and inputs.",
  ) {
    super(message, { cause });
    this.name = "SubmissionError";
    const detail =
      cause && typeof cause === "object" && "problem" in cause
        ? cause.problem
        : cause;
    if (
      detail &&
      typeof detail === "object" &&
      "request_id" in detail &&
      typeof detail.request_id === "string"
    )
      this.request_id = detail.request_id;
    Object.defineProperty(this, "idempotency_key", { enumerable: false });
  }
}

/** The job exists even when its upload could not be confirmed. */
export class UploadError extends SubmissionError {
  override readonly _tag = "UploadError";
  override readonly stage = "upload";
  constructor(
    readonly job_id: Job["id"],
    cause?: unknown,
    key = "",
  ) {
    super(
      key,
      cause,
      "File upload unconfirmed. Check the job before resubmitting.",
    );
    this.name = "UploadError";
  }
}

/** Do not re-upload a job that has already advanced on a previous attempt. */
export async function submitFile(
  {
    job,
    upload: form,
  }: { job: Pick<Job, "id" | "status">; upload: SignedForm | null },
  { file, payload }: ReturnType<typeof prepare>,
  signal?: AbortSignal,
) {
  if (job.status !== "awaiting_upload") return;
  try {
    if (!form) throw new Error("Upload window expired");
    await upload(form, file, signal);
  } catch (cause) {
    throw new UploadError(job.id, cause, payload.idempotency_key);
  }
}
