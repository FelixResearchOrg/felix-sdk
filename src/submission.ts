import type { JobInput, JobHint, Job } from "./generated.js";
import { upload, type SignedForm } from "./storage.js";

type Input = Extract<JobInput, { kind: JobHint["kind"] }>;
type FileOptions<T extends Input> = T extends Input
  ? Omit<T, "model" | "file_name" | "idempotency_key"> & {
      file: Blob;
      file_name?: string;
      idempotency_key?: string;
      payload?: never;
    }
  : never;
export type FileJob = FileOptions<Input>;

/** Keep the bytes local and construct only the metadata accepted by the API. */
export function prepare(options: FileJob): Input {
  const { file, kind, project_id } = options;
  if ("payload" in options || !project_id?.trim() || !(file instanceof Blob))
    throw new TypeError(
      "Provide a file, project_id and job kind without a payload",
    );
  if (!file.size || file.size > 200_000_000)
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
  switch (kind) {
    case "ocr":
      return {
        ...fields,
        kind,
        model: "felix-ocr-1",
        ...(options.pages !== undefined && { pages: options.pages }),
        ...(options.index_when_done !== undefined && {
          index_when_done: options.index_when_done,
        }),
      };
    case "embedding":
      if ("pages" in options || "index_when_done" in options)
        throw new TypeError("OCR options cannot be used for embeddings");
      return { ...fields, kind, model: "felix-embed-1" };
    default:
      throw new TypeError("Expected ocr or embedding");
  }
}

/** The job exists even when its upload could not be confirmed. */
export class UploadError extends Error {
  readonly _tag = "UploadError";
  constructor(
    readonly job_id: Job["id"],
    cause?: unknown,
  ) {
    super("File upload unconfirmed. Check the job before resubmitting.", {
      cause,
    });
    this.name = "UploadError";
  }
}

/** A replay can return a job already processing, or an expired upload window. */
export async function submitFile(
  {
    job,
    upload: form,
  }: { job: Pick<Job, "id" | "status">; upload: SignedForm | null },
  file: Blob,
  signal?: AbortSignal,
): Promise<void> {
  if (job.status !== "awaiting_upload") return;
  if (!form) throw new UploadError(job.id);
  try {
    await upload(form, file, signal);
  } catch (cause) {
    signal?.throwIfAborted();
    throw new UploadError(job.id, cause);
  }
}
